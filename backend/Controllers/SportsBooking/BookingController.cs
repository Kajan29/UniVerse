using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniVerse.Api.DTOs.SportsBooking;
using UniVerse.Api.Services.SportsBooking;

namespace UniVerse.Api.Controllers.SportsBooking;

[ApiController]
[Route("api/bookings")]
public class BookingController : ControllerBase
{
    private readonly IBookingService _bookingService;
    private readonly ILogger<BookingController> _logger;

    public BookingController(IBookingService bookingService, ILogger<BookingController> logger)
    {
        _bookingService = bookingService;
        _logger = logger;
    }

    // GET: api/bookings/my-bookings
    [HttpGet("my-bookings")]
    [Authorize]
    public async Task<IActionResult> GetMyBookings()
    {
        try
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int studentId))
                return Unauthorized(new { message = "Invalid user" });

            var bookings = await _bookingService.GetStudentBookingsAsync(studentId);
            return Ok(bookings);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting student bookings");
            return StatusCode(500, new { message = "Error retrieving bookings" });
        }
    }

    // GET: api/bookings/upcoming
    [HttpGet("upcoming")]
    [Authorize]
    public async Task<IActionResult> GetUpcomingBookings()
    {
        try
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int studentId))
                return Unauthorized(new { message = "Invalid user" });

            var bookings = await _bookingService.GetUpcomingBookingsAsync(studentId);
            return Ok(bookings);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting upcoming bookings");
            return StatusCode(500, new { message = "Error retrieving bookings" });
        }
    }

    // GET: api/bookings/{id}
    [HttpGet("{id}")]
    [Authorize]
    public async Task<IActionResult> GetBookingById(int id)
    {
        try
        {
            var booking = await _bookingService.GetBookingByIdAsync(id);
            if (booking == null)
                return NotFound(new { message = "Booking not found" });

            return Ok(booking);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting booking by id");
            return StatusCode(500, new { message = "Error retrieving booking" });
        }
    }

    // POST: api/bookings
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateBooking([FromBody] CreateBookingDto dto)
    {
        try
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int studentId))
                return Unauthorized(new { message = "Invalid user" });

            var (success, message, booking) = await _bookingService.CreateBookingAsync(studentId, dto);

            if (!success)
                return BadRequest(new { message });

            return CreatedAtAction(nameof(GetBookingById), new { id = booking!.Id }, new { message, booking });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating booking");
            return StatusCode(500, new { message = "Error creating booking" });
        }
    }

    // PUT: api/bookings/{id}/cancel
    [HttpPut("{id}/cancel")]
    [Authorize]
    public async Task<IActionResult> CancelBooking(int id, [FromBody] CancelBookingDto dto)
    {
        try
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int studentId))
                return Unauthorized(new { message = "Invalid user" });

            var (success, message) = await _bookingService.CancelBookingAsync(id, studentId, dto);

            if (!success)
                return BadRequest(new { message });

            return Ok(new { message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error cancelling booking");
            return StatusCode(500, new { message = "Error cancelling booking" });
        }
    }

    // GET: api/bookings/available-slots
    [HttpGet("available-slots")]
    [Authorize]
    public async Task<IActionResult> GetAvailableSlots([FromQuery] int facilityId, [FromQuery] DateTime date)
    {
        try
        {
            var slots = await _bookingService.GetAvailableSlotsAsync(facilityId, date);
            return Ok(slots);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting available slots");
            return StatusCode(500, new { message = "Error retrieving available slots" });
        }
    }

    // GET: api/bookings/all (Admin only)
    [HttpGet("all")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> GetAllBookings()
    {
        try
        {
            var bookings = await _bookingService.GetAllBookingsAsync();
            return Ok(bookings);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting all bookings");
            return StatusCode(500, new { message = "Error retrieving bookings" });
        }
    }

    // GET: api/bookings/pending (Admin only)
    [HttpGet("pending")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> GetPendingBookings()
    {
        try
        {
            var bookings = await _bookingService.GetPendingBookingsAsync();
            return Ok(bookings);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting pending bookings");
            return StatusCode(500, new { message = "Error retrieving pending bookings" });
        }
    }

    // PUT: api/bookings/admin/{id}/approve (Admin-only legacy endpoint)
    [HttpPut("admin/{id}/approve")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> ApproveBooking(int id, [FromBody] ApproveBookingDto dto)
    {
        try
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int adminId))
                return Unauthorized(new { message = "Invalid admin" });

            var (success, message) = await _bookingService.ApproveBookingAsync(id, adminId, dto);

            if (!success)
                return BadRequest(new { message });

            return Ok(new { message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error approving booking");
            return StatusCode(500, new { message = "Error approving booking" });
        }
    }
}
