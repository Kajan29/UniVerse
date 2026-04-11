using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Services.SportsCity;

namespace UniVerse.Api.Controllers.SportsCity
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SportsBookingController : ControllerBase
    {
        private readonly IFacilityBookingService _bookingService;
        private readonly IStudentSportPointsService _sportPointsService;

        public SportsBookingController(IFacilityBookingService bookingService, IStudentSportPointsService sportPointsService)
        {
            _bookingService = bookingService;
            _sportPointsService = sportPointsService;
        }

        /// <summary>
        /// Create a new sports facility booking
        /// </summary>
        [HttpPost("create")]
        public async Task<IActionResult> CreateBooking([FromBody] CreateSportsBookingDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var currentUserId = GetCurrentUserId();
            if (currentUserId == null)
            {
                return Unauthorized(new { message = "Invalid token" });
            }

            if (currentUserId.Value != dto.StudentId)
            {
                return Forbid();
            }

            var (success, message, booking) = await _bookingService.CreateBookingAsync(dto);

            if (!success)
            {
                return BadRequest(new { message });
            }

            return Ok(new
            {
                message,
                booking
            });
        }

        /// <summary>
        /// Get all bookings for a specific student
        /// </summary>
        [HttpGet("student/{studentId}")]
        public async Task<IActionResult> GetStudentBookings(int studentId)
        {
            var currentUserId = GetCurrentUserId();
            if (currentUserId == null || currentUserId.Value != studentId)
            {
                return Forbid();
            }

            var bookings = await _bookingService.GetStudentBookingsAsync(studentId);
            return Ok(bookings);
        }

        /// <summary>
        /// Get pending booking invites for the logged-in student.
        /// </summary>
        [HttpGet("invites/pending/{studentId}")]
        public async Task<IActionResult> GetPendingInvites(int studentId)
        {
            var currentUserId = GetCurrentUserId();
            if (currentUserId == null || currentUserId.Value != studentId)
            {
                return Forbid();
            }

            var invites = await _bookingService.GetPendingInvitesAsync(studentId);
            return Ok(invites);
        }

        /// <summary>
        /// Respond to a booking invite (Accept or Reject).
        /// </summary>
        [HttpPost("invites/respond")]
        public async Task<IActionResult> RespondToInvite([FromBody] RespondBookingInviteDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var currentUserId = GetCurrentUserId();
            if (currentUserId == null)
            {
                return Unauthorized(new { message = "Invalid token" });
            }

            var (success, message, booking) = await _bookingService.RespondToInviteAsync(currentUserId.Value, dto);
            if (!success)
            {
                return BadRequest(new { message, booking });
            }

            return Ok(new { message, booking });
        }

        /// <summary>
        /// Get today's bookings across all facilities
        /// </summary>
        [HttpGet("today")]
        public async Task<IActionResult> GetTodayBookings()
        {
            var bookings = await _bookingService.GetTodayBookingsAsync();
            return Ok(bookings);
        }

        /// <summary>
        /// Get booking history with optional filters
        /// </summary>
        /// <param name="studentId">Optional: Filter by student ID</param>
        /// <param name="facilityId">Optional: Filter by facility ID</param>
        /// <param name="sportType">Optional: Filter by sport type</param>
        /// <returns>List of bookings matching the criteria</returns>
        [HttpGet("history")]
        public async Task<IActionResult> GetBookingHistory([FromQuery] int? studentId = null, [FromQuery] int? facilityId = null, [FromQuery] string? sportType = null)
        {
            var bookings = await _bookingService.GetBookingHistoryAsync(studentId, facilityId, sportType);
            return Ok(bookings);
        }

        /// <summary>
        /// Get a specific booking by ID
        /// </summary>
        [HttpGet("{bookingId}")]
        public async Task<IActionResult> GetBooking(int bookingId)
        {
            var booking = await _bookingService.GetBookingByIdAsync(bookingId);

            if (booking == null)
            {
                return NotFound(new { message = "Booking not found" });
            }

            return Ok(booking);
        }

        /// <summary>
        /// Search for players to add as connected players
        /// </summary>
        [HttpGet("search-players")]
        public async Task<IActionResult> SearchPlayers([FromQuery] string? searchTerm = null, [FromQuery] int? facilityId = null)
        {
            var currentUserId = GetCurrentUserId();
            var players = await _bookingService.SearchPlayersAsync(searchTerm ?? string.Empty, facilityId, currentUserId);
            return Ok(players);
        }

        /// <summary>
        /// Get student's current monthly points for a specific facility's sport type.
        /// </summary>
        [HttpGet("points/{studentId}/facility/{facilityId}")]
        public async Task<IActionResult> GetStudentPoints(int studentId, int facilityId)
        {
            var currentUserId = GetCurrentUserId();
            if (currentUserId == null || currentUserId.Value != studentId)
            {
                return Forbid();
            }

            var points = await _sportPointsService.GetFacilityPointsDtoAsync(studentId, facilityId);

            if (points == null)
            {
                return NotFound(new { message = "Student or facility not found" });
            }

            return Ok(points);
        }

        /// <summary>
        /// Get student's points for a specific sport and month.
        /// </summary>
        [HttpGet("points/{studentId}/sport/{sportType}/{year}/{month}")]
        public async Task<IActionResult> GetStudentPointsByMonth(int studentId, string sportType, int year, int month)
        {
            var currentUserId = GetCurrentUserId();
            if (currentUserId == null || currentUserId.Value != studentId)
            {
                return Forbid();
            }

            if (month < 1 || month > 12)
            {
                return BadRequest(new { message = "Invalid month" });
            }

            var rawPoints = default(UniVerse.Api.Models.SportsCity.StudentSportPoints);

            try
            {
                rawPoints = await _sportPointsService.GetPointsAsync(studentId, sportType, year, month);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }

            if (rawPoints == null)
            {
                return NotFound(new { message = "Points record not found for this month" });
            }

            var points = new StudentSportPointsDto
            {
                Id = rawPoints.Id,
                StudentId = rawPoints.StudentId,
                StudentName = $"{rawPoints.Student.FirstName} {rawPoints.Student.LastName}",
                StudentEmail = rawPoints.Student.Email,
                SportType = rawPoints.SportType,
                Year = rawPoints.Year,
                Month = rawPoints.Month,
                MonthlyPoints = rawPoints.MonthlyPoints,
                UsedPoints = rawPoints.UsedPoints,
                RemainingPoints = rawPoints.RemainingPoints
            };

            return Ok(points);
        }

        private int? GetCurrentUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst("nameid")?.Value
                ?? User.FindFirst("sub")?.Value;

            return int.TryParse(claim, out var userId) ? userId : null;
        }
    }
}
