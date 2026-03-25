using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/join-requests")]
public class JoinRequestsController : ControllerBase
{
    private readonly IJoinRequestService _service;

    public JoinRequestsController(IJoinRequestService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateJoinRequestDto dto)
    {
        try
        {
            return Ok(await _service.CreateRequestAsync(dto));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("team/{teamId:int}")]
    public async Task<IActionResult> TeamRequests(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _service.GetTeamRequestsAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    [HttpGet("my")]
    public async Task<IActionResult> MyRequests([FromQuery] string phone)
    {
        return Ok(await _service.GetRequestsByPhoneAsync(phone));
    }

    [HttpPut("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, [FromBody] ReviewJoinRequestDto dto)
    {
        try
        {
            await _service.ApproveAsync(id, dto.ActorUserId);
            return Ok(new { message = "Request approved." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, [FromBody] ReviewJoinRequestDto dto)
    {
        try
        {
            await _service.RejectAsync(id, dto.ActorUserId);
            return Ok(new { message = "Request rejected." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
