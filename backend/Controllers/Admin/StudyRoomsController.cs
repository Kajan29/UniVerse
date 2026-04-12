using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Admin;

namespace UniVerse.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/study-rooms")]
[Authorize(Roles = "admin,superadmin")]
public class StudyRoomsController : ControllerBase
{
    private static readonly HashSet<string> AllowedShapes = new(StringComparer.OrdinalIgnoreCase)
    {
        "rectangle",
        "l-shape",
        "u-shape",
        "circle"
    };

    private static readonly HashSet<string> AllowedEntranceSides = new(StringComparer.OrdinalIgnoreCase)
    {
        "top",
        "right",
        "bottom",
        "left"
    };

    private static readonly HashSet<string> AllowedFurnitureTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "one-side-2chair",
        "double-side-2chair",
        "double-side-3chair"
    };

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private const decimal MaxFurnitureAreaRatio = 0.50m;
    private const int MinAreaPerFurniture = 4000;

    private readonly AppDbContext _context;
    private readonly ILogger<StudyRoomsController> _logger;
    private readonly IStudyRoomTemplateService _studyRoomTemplateService;

    public StudyRoomsController(
        AppDbContext context,
        ILogger<StudyRoomsController> logger,
        IStudyRoomTemplateService studyRoomTemplateService)
    {
        _context = context;
        _logger = logger;
        _studyRoomTemplateService = studyRoomTemplateService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<StudyRoomLayoutDto>>> GetRooms()
    {
        var rooms = await _context.StudyRoomLayouts
            .AsNoTracking()
            .OrderByDescending(room => room.UpdatedAt)
            .ToListAsync();

        return Ok(rooms.Select(MapToDto));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<StudyRoomLayoutDto>> GetRoomById(int id)
    {
        var room = await _context.StudyRoomLayouts
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id);

        if (room == null)
        {
            return NotFound(new { message = "Study room not found" });
        }

        return Ok(MapToDto(room));
    }

    [HttpPost]
    public async Task<ActionResult<StudyRoomLayoutDto>> CreateRoom([FromBody] CreateStudyRoomLayoutDto dto)
    {
        var validationMessage = Validate(dto);
        if (validationMessage != null)
        {
            return BadRequest(new { message = validationMessage });
        }

        var furniture = NormalizeFurniture(dto.Furniture);
        var room = new StudyRoomLayout
        {
            Name = dto.Name.Trim(),
            Width = dto.Width,
            Height = dto.Height,
            Shape = dto.Shape.Trim().ToLowerInvariant(),
            Color = dto.Color.Trim(),
            EntranceSide = dto.EntranceSide.Trim().ToLowerInvariant(),
            AvailableFromMinutes = dto.AvailableFromMinutes,
            AvailableToMinutes = dto.AvailableToMinutes,
            LayoutJson = JsonSerializer.Serialize(furniture, JsonOptions),
            TableCount = furniture.Count,
            ChairCount = CalculateChairCount(furniture),
            PlugTableCount = furniture.Count(item => item.HasPlug),
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            CreatedByAdminId = GetAdminIdOrDefault()
        };

        _context.StudyRoomLayouts.Add(room);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Study room {RoomId} created by admin {AdminId}", room.Id, room.CreatedByAdminId);

        var response = MapToDto(room);
        return CreatedAtAction(nameof(GetRoomById), new { id = room.Id }, response);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<StudyRoomLayoutDto>> UpdateRoom(int id, [FromBody] UpdateStudyRoomLayoutDto dto)
    {
        var validationMessage = Validate(dto);
        if (validationMessage != null)
        {
            return BadRequest(new { message = validationMessage });
        }

        var room = await _context.StudyRoomLayouts.FirstOrDefaultAsync(item => item.Id == id);
        if (room == null)
        {
            return NotFound(new { message = "Study room not found" });
        }

        var furniture = NormalizeFurniture(dto.Furniture);
        room.Name = dto.Name.Trim();
        room.Width = dto.Width;
        room.Height = dto.Height;
        room.Shape = dto.Shape.Trim().ToLowerInvariant();
        room.Color = dto.Color.Trim();
        room.EntranceSide = dto.EntranceSide.Trim().ToLowerInvariant();
        room.AvailableFromMinutes = dto.AvailableFromMinutes;
        room.AvailableToMinutes = dto.AvailableToMinutes;
        room.LayoutJson = JsonSerializer.Serialize(furniture, JsonOptions);
        room.TableCount = furniture.Count;
        room.ChairCount = CalculateChairCount(furniture);
        room.PlugTableCount = furniture.Count(item => item.HasPlug);
        room.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(MapToDto(room));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteRoom(int id)
    {
        var room = await _context.StudyRoomLayouts.FirstOrDefaultAsync(item => item.Id == id);
        if (room == null)
        {
            return NotFound(new { message = "Study room not found" });
        }

        _context.StudyRoomLayouts.Remove(room);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Study room deleted successfully" });
    }

    [HttpPatch("{id:int}/toggle-active")]
    public async Task<ActionResult<StudyRoomLayoutDto>> ToggleActive(int id)
    {
        var room = await _context.StudyRoomLayouts.FirstOrDefaultAsync(item => item.Id == id);
        if (room == null)
        {
            return NotFound(new { message = "Study room not found" });
        }

        room.IsActive = !room.IsActive;
        room.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        _logger.LogInformation("Study room {RoomId} set active={IsActive} by admin {AdminId}",
            room.Id, room.IsActive, GetAdminIdOrDefault());

        return Ok(MapToDto(room));
    }

    [HttpPost("{id:int}/templates/generate")]
    public async Task<ActionResult<StudyRoomTemplateResponseDto>> GenerateTemplates(
        int id,
        [FromBody] GenerateStudyRoomTemplatesDto? dto,
        CancellationToken cancellationToken)
    {
        var room = await _context.StudyRoomLayouts
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

        if (room == null)
        {
            return NotFound(new { message = "Study room not found" });
        }

        var currentFurniture = NormalizeFurniture(DeserializeFurniture(room.LayoutJson));
        var useSelectedInventory = ShouldUseSelectedInventory(dto);

        var requestedInventory = useSelectedInventory
            ? BuildInventoryFromSelectedCounts(dto)
            : currentFurniture;

        if (requestedInventory.Count == 0)
        {
            return BadRequest(new
            {
                message = useSelectedInventory
                    ? "Selected table counts are empty. Add at least one table type count."
                    : "Add and arrange furniture first, or choose table counts in the AI Arrangement panel."
            });
        }

        var inventoryValidationMessage = ValidateTemplateInventory(room, requestedInventory);
        if (inventoryValidationMessage != null)
        {
            return BadRequest(new { message = inventoryValidationMessage });
        }

        var response = await _studyRoomTemplateService.GenerateTemplatesAsync(
            room,
            requestedInventory,
            dto?.TemplateCount ?? 5,
            cancellationToken);

        return Ok(response);
    }

    private static bool ShouldUseSelectedInventory(GenerateStudyRoomTemplatesDto? dto)
    {
        if (dto == null)
        {
            return false;
        }

        return dto.UseSelectedInventory
            || dto.OneSide2ChairCount.HasValue
            || dto.DoubleSide2ChairCount.HasValue
            || dto.DoubleSide3ChairCount.HasValue;
    }

    private static List<StudyRoomFurnitureItemDto> BuildInventoryFromSelectedCounts(GenerateStudyRoomTemplatesDto? dto)
    {
        if (dto == null)
        {
            return new List<StudyRoomFurnitureItemDto>();
        }

        var oneSideCount = Math.Max(0, dto.OneSide2ChairCount ?? 0);
        var doubleTwoCount = Math.Max(0, dto.DoubleSide2ChairCount ?? 0);
        var doubleThreeCount = Math.Max(0, dto.DoubleSide3ChairCount ?? 0);

        var inventory = new List<StudyRoomFurnitureItemDto>();
        var tableNumber = 1;

        AddType("one-side-2chair", oneSideCount);
        AddType("double-side-2chair", doubleTwoCount);
        AddType("double-side-3chair", doubleThreeCount);

        return inventory;

        void AddType(string type, int count)
        {
            var (length, width) = GetDefaultSize(type);
            for (var index = 0; index < count; index++)
            {
                inventory.Add(new StudyRoomFurnitureItemDto
                {
                    Id = $"req-{type}-{tableNumber}",
                    Type = type,
                    Length = length,
                    Width = width,
                    X = 0,
                    Y = 0,
                    Rotation = 0,
                    TableNumber = tableNumber,
                    HasPlug = false,
                    Label = $"Table {tableNumber}"
                });

                tableNumber++;
            }
        }
    }

    private static string? ValidateTemplateInventory(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var roomArea = room.Width * room.Height;
        if (roomArea <= 0)
        {
            return "Invalid room dimensions. Please update room size before generating layouts.";
        }

        var maxFurnitureCount = Math.Max(1, roomArea / MinAreaPerFurniture);
        if (inventory.Count > maxFurnitureCount)
        {
            return $"Too many tables selected for this room size. Maximum allowed is {maxFurnitureCount} tables.";
        }

        var totalFurnitureArea = inventory.Sum(item => item.Length * item.Width);
        if (totalFurnitureArea > roomArea * MaxFurnitureAreaRatio)
        {
            var usedPercent = Math.Round((decimal)totalFurnitureArea / roomArea * 100m, 1);
            var maxPercent = MaxFurnitureAreaRatio * 100m;
            return $"Selected tables use too much room area ({usedPercent}%). Reduce counts to stay below {maxPercent}% usage.";
        }

        return null;
    }

    private static StudyRoomLayoutDto MapToDto(StudyRoomLayout room)
    {
        var furniture = DeserializeFurniture(room.LayoutJson);
        return new StudyRoomLayoutDto
        {
            Id = room.Id,
            Name = room.Name,
            Width = room.Width,
            Height = room.Height,
            Shape = room.Shape,
            Color = room.Color,
            EntranceSide = room.EntranceSide,
            AvailableFromMinutes = room.AvailableFromMinutes,
            AvailableToMinutes = room.AvailableToMinutes,
            Furniture = furniture,
            TableCount = room.TableCount,
            ChairCount = room.ChairCount,
            PlugTableCount = room.PlugTableCount,
            IsActive = room.IsActive,
            CreatedAt = room.CreatedAt,
            UpdatedAt = room.UpdatedAt
        };
    }

    private static List<StudyRoomFurnitureItemDto> NormalizeFurniture(IEnumerable<StudyRoomFurnitureItemDto>? furniture)
    {
        return (furniture ?? Array.Empty<StudyRoomFurnitureItemDto>())
            .Where(item => !string.IsNullOrWhiteSpace(item.Id))
            .Select(item => new StudyRoomFurnitureItemDto
            {
                Id = item.Id.Trim(),
                Type = item.Type.Trim().ToLowerInvariant(),
                Length = NormalizeDimension(item.Length, item.Type.Trim().ToLowerInvariant(), isLength: true),
                Width = NormalizeDimension(item.Width, item.Type.Trim().ToLowerInvariant(), isLength: false),
                X = item.X,
                Y = item.Y,
                Rotation = item.Rotation,
                TableNumber = item.TableNumber,
                HasPlug = item.HasPlug,
                Label = item.Label.Trim()
            })
            .ToList();
    }

    private static List<StudyRoomFurnitureItemDto> DeserializeFurniture(string? layoutJson)
    {
        if (string.IsNullOrWhiteSpace(layoutJson))
        {
            return new List<StudyRoomFurnitureItemDto>();
        }

        try
        {
            var direct = JsonSerializer.Deserialize<List<StudyRoomFurnitureItemDto>>(layoutJson, JsonOptions);
            if (direct != null && direct.Count > 0)
            {
                return direct;
            }

            using var document = JsonDocument.Parse(layoutJson);
            if (document.RootElement.ValueKind == JsonValueKind.Object)
            {
                var candidateArray = GetFirstFurnitureArray(document.RootElement);
                if (candidateArray.HasValue)
                {
                    var extracted = JsonSerializer.Deserialize<List<StudyRoomFurnitureItemDto>>(
                        candidateArray.Value.GetRawText(),
                        JsonOptions);

                    if (extracted != null)
                    {
                        return extracted;
                    }
                }
            }

            return new List<StudyRoomFurnitureItemDto>();
        }
        catch
        {
            return new List<StudyRoomFurnitureItemDto>();
        }
    }

    private static JsonElement? GetFirstFurnitureArray(JsonElement root)
    {
        var keys = new[] { "furniture", "items", "layout", "placedFurniture" };
        foreach (var key in keys)
        {
            if (root.TryGetProperty(key, out var value) && value.ValueKind == JsonValueKind.Array)
            {
                return value;
            }
        }

        return null;
    }

    private static int CalculateChairCount(IEnumerable<StudyRoomFurnitureItemDto> furniture)
    {
        return furniture.Sum(item => item.Type switch
        {
            "one-side-2chair" => 2,
            "double-side-2chair" => 4,
            "double-side-3chair" => 6,
            _ => 0
        });
    }

    private static string? Validate(CreateStudyRoomLayoutDto dto)
    {
        var normalizedFurniture = NormalizeFurniture(dto.Furniture);

        if (!AllowedShapes.Contains(dto.Shape.Trim()))
        {
            return "Invalid room shape";
        }

        if (normalizedFurniture.Any(item => string.IsNullOrWhiteSpace(item.Type) || !AllowedFurnitureTypes.Contains(item.Type.Trim())))
        {
            return "Invalid furniture type found in room layout";
        }

        if (!AllowedEntranceSides.Contains(dto.EntranceSide.Trim()))
        {
            return "Invalid entrance side";
        }

        if (dto.AvailableFromMinutes < 0 || dto.AvailableFromMinutes > 1439)
        {
            return "Room opening time must be between 00:00 and 23:59.";
        }

        if (dto.AvailableToMinutes < 1 || dto.AvailableToMinutes > 1440)
        {
            return "Room closing time must be between 00:01 and 24:00.";
        }

        if (dto.AvailableToMinutes <= dto.AvailableFromMinutes)
        {
            return "Room closing time must be later than opening time.";
        }

        var roomArea = dto.Width * dto.Height;
        if (roomArea <= 0)
        {
            return "Invalid room dimensions";
        }

        var maxFurnitureCount = Math.Max(1, roomArea / MinAreaPerFurniture);
        if (normalizedFurniture.Count > maxFurnitureCount)
        {
            return $"Too many furniture items for this room size. Maximum allowed: {maxFurnitureCount}.";
        }

        var totalFurnitureArea = normalizedFurniture.Sum(item => item.Length * item.Width);
        if (totalFurnitureArea > roomArea * MaxFurnitureAreaRatio)
        {
            return "Furniture takes too much space for this room. Reduce furniture size or count.";
        }

        if (normalizedFurniture.Any(item =>
        {
            var (vx, vy, vw, vh) = GetVisualBounds(item);
            return vx < 0 || vy < 0 || vx + vw > dto.Width || vy + vh > dto.Height;
        }))
        {
            return "Some furniture is outside room boundaries. Adjust sizes or positions.";
        }

        // Check furniture-to-furniture overlap
        var overlapCount = CountFurnitureOverlaps(normalizedFurniture);
        if (overlapCount > 0)
        {
            return $"Found {overlapCount} overlapping furniture pair{(overlapCount > 1 ? "s" : "")}. Drag items apart so they don't overlap.";
        }

        return null;
    }

    private static int CountFurnitureOverlaps(List<StudyRoomFurnitureItemDto> furniture)
    {
        var count = 0;

        for (var i = 0; i < furniture.Count; i++)
        {
            var a = GetVisualBounds(furniture[i]);
            for (var j = i + 1; j < furniture.Count; j++)
            {
                var b = GetVisualBounds(furniture[j]);
                // Only reject actual overlaps (rectangles intersecting), not tight spacing
                if (a.vx < b.vx + b.vw
                    && a.vx + a.vw > b.vx
                    && a.vy < b.vy + b.vh
                    && a.vy + a.vh > b.vy)
                {
                    count++;
                }
            }
        }

        return count;
    }

    private static (int vx, int vy, int vw, int vh) GetVisualBounds(StudyRoomFurnitureItemDto item)
    {
        var rot = ((item.Rotation % 360) + 360) % 360;
        if (rot is 90 or 270)
        {
            var cx = item.X + item.Length / 2;
            var cy = item.Y + item.Width / 2;
            return (cx - item.Width / 2, cy - item.Length / 2, item.Width, item.Length);
        }
        return (item.X, item.Y, item.Length, item.Width);
    }

    private static int NormalizeDimension(int value, string type, bool isLength)
    {
        var (defaultLength, defaultWidth) = GetDefaultSize(type);
        var fallback = isLength ? defaultLength : defaultWidth;

        if (value <= 0)
        {
            return fallback;
        }

        var min = isLength ? 60 : 50;
        var max = isLength ? 220 : 160;
        return Math.Clamp(value, min, max);
    }

    private static (int length, int width) GetDefaultSize(string type)
    {
        return type switch
        {
            "one-side-2chair" => (90, 60),
            "double-side-2chair" => (90, 80),
            "double-side-3chair" => (120, 80),
            _ => (90, 60)
        };
    }

    private int? GetAdminIdOrDefault()
    {
        var value = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? User.FindFirst("sub")?.Value
                    ?? User.FindFirst("userId")?.Value;

        return int.TryParse(value, out var adminId) && adminId > 0 ? adminId : null;
    }
}