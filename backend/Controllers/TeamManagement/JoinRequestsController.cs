using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Authorize]
[Route("api/team-management/join-requests")]
public class JoinRequestsController : ControllerBase
{
    private readonly IJoinRequestService _service;

    public JoinRequestsController(IJoinRequestService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Submit([FromBody] SubmitJoinRequestDto dto)
    {
        try
        {
            return Ok(await _service.SubmitRequestAsync(GetUserId(), dto));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("pending")]
    public async Task<IActionResult> Pending([FromQuery] int teamId)
    {
        try
        {
            return Ok(await _service.GetPendingRequestsForPresidentAsync(GetUserId(), teamId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    [HttpGet("my")]
    public async Task<IActionResult> MyRequests()
    {
        try
        {
            return Ok(await _service.GetMyRequestsAsync(GetUserId()));
        }
        catch (InvalidOperationException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch
        {
            // Keep join page stable even when request history retrieval fails unexpectedly.
            return Ok(new List<JoinRequestResponseDto>());
        }
    }

    [HttpPut("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id)
    {
        try
        {
            await _service.ApproveAsync(id, GetUserId());
            return Ok(new { message = "Request approved." });
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, [FromBody] RejectJoinRequestDto dto)
    {
        try
        {
            await _service.RejectAsync(id, GetUserId(), dto.Reason);
            return Ok(new { message = "Request rejected." });
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    private int GetUserId()
    {
        var claimValue = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub")
            ?? User.FindFirstValue("userId")
            ?? User.FindFirstValue("id")
            ?? User.FindFirstValue("nameid");

        if (!int.TryParse(claimValue, out var userId))
        {
            throw new InvalidOperationException("Unable to resolve authenticated user.");
        }

        return userId;
    }
}
