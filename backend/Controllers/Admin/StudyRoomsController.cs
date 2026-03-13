using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;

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

    private static readonly HashSet<string> AllowedFurnitureTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "one-side-2chair",
        "double-side-2chair",
        "double-side-3chair"
    };

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly AppDbContext _context;
    private readonly ILogger<StudyRoomsController> _logger;

    public StudyRoomsController(AppDbContext context, ILogger<StudyRoomsController> logger)
    {
        _context = context;
        _logger = logger;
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
            LayoutJson = JsonSerializer.Serialize(furniture, JsonOptions),
            TableCount = furniture.Count,
            ChairCount = CalculateChairCount(furniture),
            PlugTableCount = furniture.Count(item => item.HasPlug),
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
            Furniture = furniture,
            TableCount = room.TableCount,
            ChairCount = room.ChairCount,
            PlugTableCount = room.PlugTableCount,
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
            return JsonSerializer.Deserialize<List<StudyRoomFurnitureItemDto>>(layoutJson, JsonOptions) ?? new List<StudyRoomFurnitureItemDto>();
        }
        catch
        {
            return new List<StudyRoomFurnitureItemDto>();
        }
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
        if (!AllowedShapes.Contains(dto.Shape.Trim()))
        {
            return "Invalid room shape";
        }

        if (dto.Furniture.Any(item => string.IsNullOrWhiteSpace(item.Type) || !AllowedFurnitureTypes.Contains(item.Type.Trim())))
        {
            return "Invalid furniture type found in room layout";
        }

        return null;
    }

    private int? GetAdminIdOrDefault()
    {
        var value = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? User.FindFirst("sub")?.Value
                    ?? User.FindFirst("userId")?.Value;

        return int.TryParse(value, out var adminId) && adminId > 0 ? adminId : null;
    }
}