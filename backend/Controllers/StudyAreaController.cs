using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.StudyArea;
using UniVerse.Api.Models;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/study-area")]
public class StudyAreaController : ControllerBase
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly AppDbContext _context;

    public StudyAreaController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("rooms")]
    public async Task<ActionResult<IEnumerable<StudyAreaRoomDto>>> GetActiveRooms()
    {
        var rooms = await _context.StudyRoomLayouts
            .AsNoTracking()
            .Where(room => room.IsActive)
            .OrderBy(room => room.Name)
            .ToListAsync();

        return Ok(rooms.Select(MapRoom));
    }

    [HttpGet("rooms/{roomId:int}/availability")]
    public async Task<ActionResult<StudyAreaAvailabilityResponseDto>> GetChairAvailability(
        int roomId,
        [FromQuery] DateTime slotStartUtc,
        [FromQuery] DateTime slotEndUtc)
    {
        if (!IsValidSlot(slotStartUtc, slotEndUtc, out var slotValidation, requireFutureStart: false))
        {
            return BadRequest(new { message = slotValidation });
        }

        var room = await _context.StudyRoomLayouts
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == roomId && item.IsActive);

        if (room == null)
        {
            return NotFound(new { message = "Study room not found." });
        }

        if (!IsWithinRoomAvailability(room, slotStartUtc, slotEndUtc, out var roomAvailabilityValidation))
        {
            return BadRequest(new { message = roomAvailabilityValidation });
        }

        var now = DateTime.UtcNow;
        var chairs = BuildChairs(room.LayoutJson);
        if (chairs.Count == 0 && room.ChairCount > 0)
        {
            chairs = BuildFallbackChairs(room);
        }
        var overlappingBookings = await _context.StudySeatBookings
            .AsNoTracking()
            .Include(item => item.BookedByUser)
            .Where(item => item.StudyRoomLayoutId == roomId
                && (item.Status == StudySeatBookingStatus.Confirmed || item.Status == StudySeatBookingStatus.Pending)
                && item.StartTimeUtc < slotEndUtc
                && slotStartUtc < item.EndTimeUtc)
            .ToListAsync();

        var response = new StudyAreaAvailabilityResponseDto
        {
            RoomId = roomId,
            SlotStartUtc = slotStartUtc,
            SlotEndUtc = slotEndUtc,
            Chairs = chairs.Select(chair =>
            {
                var booking = overlappingBookings.FirstOrDefault(item =>
                    item.ChairId.Equals(chair.ChairId, StringComparison.OrdinalIgnoreCase));

                if (booking == null)
                {
                    return new StudyAreaChairAvailabilityDto
                    {
                        ChairId = chair.ChairId,
                        Label = chair.Label,
                        TableNumber = chair.TableNumber,
                        X = chair.X,
                        Y = chair.Y,
                        Rotation = chair.Rotation,
                        Status = "available",
                        StatusText = "Available",
                    };
                }

                var inUseNow = booking.StartTimeUtc <= now && now < booking.EndTimeUtc;
                return new StudyAreaChairAvailabilityDto
                {
                    BookingId = booking.Id,
                    ChairId = chair.ChairId,
                    Label = chair.Label,
                    TableNumber = chair.TableNumber,
                    X = chair.X,
                    Y = chair.Y,
                    Rotation = chair.Rotation,
                    Status = inUseNow ? "in-use" : "booked",
                    StatusText = inUseNow ? "In use right now" : "Booked for this time",
                    BookedFromUtc = booking.StartTimeUtc,
                    BookedToUtc = booking.EndTimeUtc,
                    BookedByName = BuildUserName(booking.BookedByUser?.FirstName, booking.BookedByUser?.LastName),
                };
            }).ToList()
        };

        return Ok(response);
    }

    [Authorize]
    [HttpPost("bookings")]
    public async Task<ActionResult<StudySeatBookingDto>> CreateBooking([FromBody] CreateStudySeatBookingDto dto)
    {
        // Booking is only allowed for signed-in students; admins and other roles are blocked here.
        if (!IsStudentUser())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only logged-in students can book study seats." });
        }

        // Enforce a valid future time range before checking room/chair rules.
        if (!IsValidSlot(dto.StartTimeUtc, dto.EndTimeUtc, out var slotValidation, requireFutureStart: true))
        {
            return BadRequest(new { message = slotValidation });
        }

        var room = await _context.StudyRoomLayouts
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == dto.RoomId && item.IsActive);

        if (room == null)
        {
            return NotFound(new { message = "Study room not found." });
        }

        if (!IsWithinRoomAvailability(room, dto.StartTimeUtc, dto.EndTimeUtc, out var roomAvailabilityValidation))
        {
            return BadRequest(new { message = roomAvailabilityValidation });
        }

        // The chair must exist in the selected room layout, otherwise the request is invalid.
        var chairs = BuildChairs(room.LayoutJson);
        var chair = chairs.FirstOrDefault(item => item.ChairId.Equals(dto.ChairId.Trim(), StringComparison.OrdinalIgnoreCase));
        if (chair == null)
        {
            return BadRequest(new { message = "Invalid chair selection for this room." });
        }

        // Reject overlapping reservations for the same chair before creating the booking.
        var hasConflict = await _context.StudySeatBookings
            .AnyAsync(item => item.StudyRoomLayoutId == dto.RoomId
                && (item.Status == StudySeatBookingStatus.Confirmed || item.Status == StudySeatBookingStatus.Pending)
                && item.ChairId == chair.ChairId
                && item.StartTimeUtc < dto.EndTimeUtc
                && dto.StartTimeUtc < item.EndTimeUtc);

        if (hasConflict)
        {
            return Conflict(new { message = "This chair is already booked for the selected date and time." });
        }

        var currentUserId = GetUserIdOrDefault();
        if (currentUserId <= 0)
        {
            return Unauthorized(new { message = "Invalid user token." });
        }

        var currentUser = await _context.Users
            .FirstOrDefaultAsync(item => item.Id == currentUserId);

        if (currentUser == null)
        {
            return Unauthorized(new { message = "User account not found." });
        }

        // Admin-applied restrictions are enforced here even if the user is otherwise authenticated.
        if (currentUser.StudyAreaBookingRestrictedUntilUtc.HasValue
            && currentUser.StudyAreaBookingRestrictedUntilUtc.Value > DateTime.UtcNow)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "You are restricted from booking study chairs. Contact admin.",
                restrictedUntilUtc = currentUser.StudyAreaBookingRestrictedUntilUtc,
                restrictionReason = currentUser.StudyAreaBookingRestrictionReason,
            });
        }

        var userAlreadyHasBooking = await _context.StudySeatBookings
            .AnyAsync(item => item.BookedByUserId == currentUserId
                && (item.Status == StudySeatBookingStatus.Confirmed || item.Status == StudySeatBookingStatus.Pending)
                && item.StartTimeUtc < dto.EndTimeUtc
                && dto.StartTimeUtc < item.EndTimeUtc);

        if (userAlreadyHasBooking)
        {
            return Conflict(new { message = "You already have a booking that overlaps this time slot. Choose a different time or cancel the overlapping booking." });
        }

        // Once every validation passes, persist the booking and return the normalized API response.
        var booking = new StudySeatBooking
        {
            StudyRoomLayoutId = dto.RoomId,
            ChairId = chair.ChairId,
            ChairLabel = chair.Label,
            StartTimeUtc = dto.StartTimeUtc,
            EndTimeUtc = dto.EndTimeUtc,
            BookedByUserId = currentUserId,
            Status = StudySeatBookingStatus.Pending,
            CreatedAtUtc = DateTime.UtcNow,
        };

        _context.StudySeatBookings.Add(booking);
        await _context.SaveChangesAsync();

        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == booking.BookedByUserId);

        var response = new StudySeatBookingDto
        {
            Id = booking.Id,
            RoomId = room.Id,
            RoomName = room.Name,
            ChairId = booking.ChairId,
            ChairLabel = booking.ChairLabel,
            BookedByUserId = booking.BookedByUserId,
            BookedByName = BuildUserName(user?.FirstName, user?.LastName),
            StartTimeUtc = booking.StartTimeUtc,
            EndTimeUtc = booking.EndTimeUtc,
            Status = booking.Status,
            CreatedAtUtc = booking.CreatedAtUtc,
        };

        return Ok(response);
    }

    [Authorize]
    [HttpPost("bookings/{bookingId:int}/reports")]
    public async Task<ActionResult<StudySeatBookingReportDto>> CreateBookingReport(int bookingId, [FromBody] CreateStudySeatBookingReportDto dto)
    {
        if (!IsStudentUser())
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only logged-in students can submit booking reports." });
        }

        var reporterId = GetUserIdOrDefault();
        if (reporterId <= 0)
        {
            return Unauthorized(new { message = "Invalid user token." });
        }

        var normalizedReason = NormalizeReportReason(dto.Reason);
        if (normalizedReason == null)
        {
            return BadRequest(new { message = "Reason must be user-not-present, user-disruptive, or other-booking-issue." });
        }

        var details = string.IsNullOrWhiteSpace(dto.Details) ? null : dto.Details.Trim();
        if (normalizedReason == StudySeatBookingReportReason.OtherBookingIssue && string.IsNullOrWhiteSpace(details))
        {
            return BadRequest(new { message = "Please provide details for other booking issues." });
        }

        var booking = await _context.StudySeatBookings
            .Include(item => item.StudyRoomLayout)
            .Include(item => item.BookedByUser)
            .FirstOrDefaultAsync(item => item.Id == bookingId);

        if (booking == null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        if (!string.Equals(booking.Status, StudySeatBookingStatus.Confirmed, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Only confirmed bookings can be reported." });
        }

        if (booking.BookedByUserId == reporterId)
        {
            return BadRequest(new { message = "You cannot report your own booking." });
        }

        var nowUtc = DateTime.UtcNow;
        if (nowUtc < booking.StartTimeUtc || nowUtc >= booking.EndTimeUtc)
        {
            return Conflict(new { message = "You can only report while the booking is currently active." });
        }

        var alreadyReported = await _context.StudySeatBookingReports
            .AnyAsync(item => item.BookingId == bookingId
                && item.ReportedByUserId == reporterId);

        if (alreadyReported)
        {
            return Conflict(new { message = "You already submitted a report for this booking." });
        }

        var report = new StudySeatBookingReport
        {
            BookingId = bookingId,
            ReportedByUserId = reporterId,
            Reason = normalizedReason,
            Details = details,
            Status = StudySeatBookingReportStatus.Pending,
            CreatedAtUtc = nowUtc,
        };

        _context.StudySeatBookingReports.Add(report);
        await _context.SaveChangesAsync();

        var reporter = await _context.Users
            .AsNoTracking()
            .Where(item => item.Id == reporterId)
            .Select(item => new { item.FirstName, item.LastName })
            .FirstOrDefaultAsync();

        return Ok(new StudySeatBookingReportDto
        {
            Id = report.Id,
            BookingId = booking.Id,
            ReportedByUserId = report.ReportedByUserId,
            ReportedByName = BuildUserName(reporter?.FirstName, reporter?.LastName),
            ReportedUserId = booking.BookedByUserId,
            ReportedUserName = BuildUserName(booking.BookedByUser?.FirstName, booking.BookedByUser?.LastName),
            RoomId = booking.StudyRoomLayoutId,
            RoomName = booking.StudyRoomLayout?.Name ?? "Unknown Room",
            ChairId = booking.ChairId,
            ChairLabel = booking.ChairLabel,
            Reason = report.Reason,
            Details = report.Details,
            Status = report.Status,
            CreatedAtUtc = report.CreatedAtUtc,
        });
    }

    [Authorize]
    [HttpGet("my-bookings")]
    public async Task<ActionResult<IEnumerable<StudySeatBookingDto>>> GetMyBookings()
    {
        var userId = GetUserIdOrDefault();
        if (userId <= 0)
        {
            return Unauthorized(new { message = "Invalid user token." });
        }

        var bookings = await _context.StudySeatBookings
            .AsNoTracking()
            .Include(item => item.StudyRoomLayout)
            .Where(item => item.BookedByUserId == userId)
            .OrderByDescending(item => item.StartTimeUtc)
            .Take(30)
            .ToListAsync();

        var user = await _context.Users
            .AsNoTracking()
            .Where(item => item.Id == userId)
            .Select(item => new { item.FirstName, item.LastName })
            .FirstOrDefaultAsync();

        var userName = BuildUserName(user?.FirstName, user?.LastName);
        var response = bookings.Select(item => new StudySeatBookingDto
        {
            Id = item.Id,
            RoomId = item.StudyRoomLayoutId,
            RoomName = item.StudyRoomLayout?.Name ?? "Unknown Room",
            ChairId = item.ChairId,
            ChairLabel = item.ChairLabel,
            BookedByUserId = item.BookedByUserId,
            BookedByName = userName,
            StartTimeUtc = item.StartTimeUtc,
            EndTimeUtc = item.EndTimeUtc,
            Status = item.Status,
            CreatedAtUtc = item.CreatedAtUtc,
        });

        return Ok(response);
    }

    [Authorize]
    [HttpDelete("bookings/{bookingId:int}")]
    public async Task<ActionResult<StudySeatBookingDto>> CancelMyBooking(int bookingId)
    {
        var userId = GetUserIdOrDefault();
        if (userId <= 0)
        {
            return Unauthorized(new { message = "Invalid user token." });
        }

        var booking = await _context.StudySeatBookings
            .Include(item => item.StudyRoomLayout)
            .Include(item => item.BookedByUser)
            .FirstOrDefaultAsync(item => item.Id == bookingId && item.BookedByUserId == userId);

        if (booking == null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        if (!string.Equals(booking.Status, StudySeatBookingStatus.Confirmed, StringComparison.OrdinalIgnoreCase)
            && !string.Equals(booking.Status, StudySeatBookingStatus.Pending, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "This booking is already cancelled." });
        }

        booking.Status = StudySeatBookingStatus.Cancelled;
        await _context.SaveChangesAsync();

        var response = new StudySeatBookingDto
        {
            Id = booking.Id,
            RoomId = booking.StudyRoomLayoutId,
            RoomName = booking.StudyRoomLayout?.Name ?? "Unknown Room",
            ChairId = booking.ChairId,
            ChairLabel = booking.ChairLabel,
            BookedByUserId = booking.BookedByUserId,
            BookedByName = BuildUserName(booking.BookedByUser?.FirstName, booking.BookedByUser?.LastName),
            StartTimeUtc = booking.StartTimeUtc,
            EndTimeUtc = booking.EndTimeUtc,
            Status = booking.Status,
            CreatedAtUtc = booking.CreatedAtUtc,
        };

        return Ok(response);
    }

    private static StudyAreaRoomDto MapRoom(StudyRoomLayout room)
    {
        var furniture = DeserializeFurniture(room.LayoutJson);
        var chairs = BuildChairs(room.LayoutJson);
        if (chairs.Count == 0 && room.ChairCount > 0)
        {
            chairs = BuildFallbackChairs(room);
        }

        return new StudyAreaRoomDto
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
            TableCount = room.TableCount,
            ChairCount = room.ChairCount,
            Furniture = furniture,
            Chairs = chairs,
        };
    }

    private static bool IsValidSlot(DateTime startUtc, DateTime endUtc, out string message, bool requireFutureStart)
    {
        if (startUtc == default || endUtc == default)
        {
            message = "Booking start and end times are required.";
            return false;
        }

        if (startUtc.Kind != DateTimeKind.Utc || endUtc.Kind != DateTimeKind.Utc)
        {
            message = "Booking times must be provided in UTC format.";
            return false;
        }

        if (endUtc <= startUtc)
        {
            message = "Booking end time must be later than start time.";
            return false;
        }

        if ((endUtc - startUtc) > TimeSpan.FromHours(8))
        {
            message = "Booking duration cannot exceed 8 hours.";
            return false;
        }

        if (startUtc.Date != endUtc.Date)
        {
            message = "Booking start and end times must be on the same date.";
            return false;
        }

        var nowUtc = DateTime.UtcNow;
        if (requireFutureStart && startUtc < nowUtc)
        {
            message = "You cannot create a booking in the past.";
            return false;
        }

        if (!requireFutureStart && endUtc <= nowUtc)
        {
            message = "Selected slot has already ended.";
            return false;
        }

        message = string.Empty;
        return true;
    }

    private static bool IsWithinRoomAvailability(StudyRoomLayout room, DateTime slotStartUtc, DateTime slotEndUtc, out string message)
    {
        var openMinutes = Math.Clamp(room.AvailableFromMinutes, 0, 1439);
        var closeMinutes = Math.Clamp(room.AvailableToMinutes, 1, 1440);

        if (closeMinutes <= openMinutes)
        {
            message = "This study room has invalid availability settings. Contact admin.";
            return false;
        }

        var localStart = slotStartUtc.ToLocalTime();
        var localEnd = slotEndUtc.ToLocalTime();

        var startMinutes = (localStart.Hour * 60) + localStart.Minute;
        var endMinutes = (localEnd.Hour * 60) + localEnd.Minute;

        if (startMinutes < openMinutes || endMinutes > closeMinutes)
        {
            message = $"Booking must be inside room availability ({FormatMinutes(openMinutes)} to {FormatMinutes(closeMinutes)} local time).";
            return false;
        }

        message = string.Empty;
        return true;
    }

    private static string FormatMinutes(int minutes)
    {
        var safeMinutes = Math.Clamp(minutes, 0, 1440);
        var hour = safeMinutes / 60;
        var minute = safeMinutes % 60;
        return $"{hour:D2}:{minute:D2}";
    }

    private static List<StudyAreaRoomFurnitureItemDto> DeserializeFurniture(string? layoutJson)
    {
        if (string.IsNullOrWhiteSpace(layoutJson))
        {
            return new List<StudyAreaRoomFurnitureItemDto>();
        }

        try
        {
            var direct = JsonSerializer.Deserialize<List<StudyAreaRoomFurnitureItemDto>>(layoutJson, JsonOptions);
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
                    var extracted = JsonSerializer.Deserialize<List<StudyAreaRoomFurnitureItemDto>>(
                        candidateArray.Value.GetRawText(),
                        JsonOptions);

                    if (extracted != null)
                    {
                        return extracted;
                    }
                }
            }

            return new List<StudyAreaRoomFurnitureItemDto>();
        }
        catch
        {
            return new List<StudyAreaRoomFurnitureItemDto>();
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

    private static List<StudyAreaChairDto> BuildChairs(string? layoutJson)
    {
        var furniture = DeserializeFurniture(layoutJson);
        var chairs = new List<StudyAreaChairDto>();

        foreach (var item in furniture)
        {
            var tableNumber = item.TableNumber > 0 ? item.TableNumber : 1;
            var normalizedType = item.Type.Trim().ToLowerInvariant();

            // Default dimensions must match the admin FurnitureRenderer template sizes
            var (defaultLength, defaultWidth) = normalizedType switch
            {
                "double-side-2chair" => (90, 80),
                "double-side-3chair" => (120, 80),
                _ => (90, 60), // one-side-2chair
            };
            var tableLength = item.Length > 0 ? item.Length : defaultLength;
            var tableWidth = item.Width > 0 ? item.Width : defaultWidth;

            // Anchors are (relX, relY, rotation) where relX/relY place the chair CENTER
            // relative to the furniture bounding box.  Chairs are nudged 2 units
            // closer to the table surface vs raw template positions so the gap
            // between chair edge and table is ~1 unit instead of ~3.
            var seatAnchors = normalizedType switch
            {
                "double-side-2chair" => new[]
                {
                    (26.0d / 90, 15.5d / 80, 0),    // top-left
                    (64.0d / 90, 15.5d / 80, 0),    // top-right
                    (26.0d / 90, 60.5d / 80, 180),  // bottom-left
                    (64.0d / 90, 60.5d / 80, 180),  // bottom-right
                },
                "double-side-3chair" => new[]
                {
                    (24.0d / 120, 15.5d / 80, 0),   // top-left
                    (60.0d / 120, 15.5d / 80, 0),   // top-center
                    (96.0d / 120, 15.5d / 80, 0),   // top-right
                    (24.0d / 120, 60.5d / 80, 180), // bottom-left
                    (60.0d / 120, 60.5d / 80, 180), // bottom-center
                    (96.0d / 120, 60.5d / 80, 180), // bottom-right
                },
                _ => new[]
                {
                    (26.0d / 90, 14.5d / 60, 0),    // top-left
                    (64.0d / 90, 14.5d / 60, 0),    // top-right
                },
            };

            for (var index = 0; index < seatAnchors.Length; index++)
            {
                var anchor = seatAnchors[index];
                var rawX = item.X + (tableLength * anchor.Item1);
                var rawY = item.Y + (tableWidth * anchor.Item2);
                var rotated = RotatePoint(rawX, rawY, item.X + (tableLength / 2.0d), item.Y + (tableWidth / 2.0d), item.Rotation);

                chairs.Add(new StudyAreaChairDto
                {
                    ChairId = $"T{tableNumber}-S{index + 1}",
                    Label = $"Table {tableNumber} - Seat {index + 1}",
                    TableNumber = tableNumber,
                    X = Math.Round(rotated.X, 2),
                    Y = Math.Round(rotated.Y, 2),
                    Rotation = (item.Rotation + anchor.Item3) % 360,
                });
            }
        }

        return chairs;
    }

    private static (double X, double Y) RotatePoint(double x, double y, double centerX, double centerY, int rotationDegrees)
    {
        if (rotationDegrees == 0)
        {
            return (x, y);
        }

        var radians = Math.PI * rotationDegrees / 180.0d;
        var translatedX = x - centerX;
        var translatedY = y - centerY;

        var rotatedX = (translatedX * Math.Cos(radians)) - (translatedY * Math.Sin(radians));
        var rotatedY = (translatedX * Math.Sin(radians)) + (translatedY * Math.Cos(radians));

        return (rotatedX + centerX, rotatedY + centerY);
    }

    private static List<StudyAreaChairDto> BuildFallbackChairs(StudyRoomLayout room)
    {
        var chairs = new List<StudyAreaChairDto>();
        var count = Math.Max(0, room.ChairCount);
        if (count == 0)
        {
            return chairs;
        }

        var columns = Math.Max(4, Math.Min(12, (int)Math.Ceiling(Math.Sqrt(count))));
        var rows = (int)Math.Ceiling(count / (double)columns);
        var horizontalGap = room.Width / (columns + 1.0d);
        var verticalGap = room.Height / (rows + 1.0d);

        for (var index = 0; index < count; index++)
        {
            var row = index / columns;
            var column = index % columns;

            chairs.Add(new StudyAreaChairDto
            {
                ChairId = $"F-S{index + 1}",
                Label = $"Seat {index + 1}",
                TableNumber = 0,
                X = Math.Round((column + 1) * horizontalGap, 2),
                Y = Math.Round((row + 1) * verticalGap, 2),
                Rotation = 0,
            });
        }

        return chairs;
    }

    private bool IsStudentUser()
    {
        var userType = User.FindFirst("userType")?.Value;
        return string.Equals(userType, "User", StringComparison.OrdinalIgnoreCase);
    }

    private int GetUserIdOrDefault()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value
            ?? User.FindFirst("userId")?.Value;

        return int.TryParse(sub, out var userId) ? userId : 0;
    }

    private static string BuildUserName(string? firstName, string? lastName)
    {
        var fullName = string.Join(' ', new[] { firstName, lastName }.Where(value => !string.IsNullOrWhiteSpace(value)));
        return string.IsNullOrWhiteSpace(fullName) ? "Student" : fullName;
    }

    private static string? NormalizeReportReason(string reason)
    {
        var normalized = reason.Trim().ToLowerInvariant();
        return normalized switch
        {
            StudySeatBookingReportReason.UserNotPresent => StudySeatBookingReportReason.UserNotPresent,
            StudySeatBookingReportReason.UserDisruptive => StudySeatBookingReportReason.UserDisruptive,
            StudySeatBookingReportReason.OtherBookingIssue => StudySeatBookingReportReason.OtherBookingIssue,
            _ => null,
        };
    }
}
