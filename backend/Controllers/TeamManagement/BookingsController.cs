using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/team-management/bookings")]
public class BookingsController : ControllerBase
{
    private readonly IBookingService _service;

    public BookingsController(IBookingService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] BookingRequestDto dto)
    {
        try
        {
            return Ok(await _service.RequestBookingAsync(dto));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("/api/facility/book")]
    public async Task<IActionResult> BookFacility([FromBody] BookingRequestDto dto)
    {
        return await Create(dto);
    }

    [HttpPut("/api/facility/pending/{bookingId:int}/change")]
    public async Task<IActionResult> ChangePendingBooking(int bookingId, [FromBody] UpdatePendingBookingDto dto)
    {
        try
        {
            return Ok(await _service.UpdatePendingBookingAsync(bookingId, dto));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("/api/facility/approve")]
    public async Task<IActionResult> ApproveOrReject([FromBody] BookingApprovalDto dto)
    {
        try
        {
            return Ok(await _service.ApproveOrRejectAsync(dto));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("/api/facility/availability")]
    public async Task<IActionResult> GetAvailability([FromQuery] int facilityId, [FromQuery] DateTime date, [FromQuery] int actorUserId, [FromQuery] int? teamId)
    {
        try
        {
            return Ok(await _service.GetFacilityAvailabilityAsync(facilityId, date, actorUserId, teamId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("/api/facility/facilities")]
    public async Task<IActionResult> GetFacilityCatalog([FromQuery] string? sportType)
    {
        return Ok(await _service.GetFacilityCatalogAsync(sportType));
    }

    [HttpGet("/api/facility/my-bookings")]
    public async Task<IActionResult> GetMyBookings([FromQuery] int actorUserId)
    {
        return Ok(await _service.GetBookingsForUserAsync(actorUserId));
    }

    [HttpGet("team/{teamId:int}")]
    public async Task<IActionResult> GetByTeam(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _service.GetTeamBookingsAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    [HttpGet("team/{teamId:int}/facilities")]
    public async Task<IActionResult> GetCaptainFacilities(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _service.GetFacilitiesForCaptainAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("/api/facility/pending")]
    public async Task<IActionResult> PendingApprovals([FromQuery] int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _service.GetPendingApprovalsAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
