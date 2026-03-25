using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/team-management/points")]
public class PointsController : ControllerBase
{
    private readonly IPointsService _service;

    public PointsController(IPointsService service)
    {
        _service = service;
    }

    [HttpPut]
    public async Task<IActionResult> Assign([FromBody] AssignPointsDto dto)
    {
        try
        {
            await _service.AssignPointsAsync(dto);
            return Ok(new { message = "Points updated." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("leaderboard/{teamId:int}")]
    public async Task<IActionResult> Leaderboard(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _service.GetLeaderboardAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }
}
