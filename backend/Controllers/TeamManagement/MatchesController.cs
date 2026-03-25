using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/team-management/matches")]
public class MatchesController : ControllerBase
{
    private readonly IMatchService _service;

    public MatchesController(IMatchService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMatchDto dto)
    {
        try
        {
            return Ok(await _service.CreateMatchAsync(dto));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("team/{teamId:int}")]
    public async Task<IActionResult> GetByTeam(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _service.GetTeamMatchesAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }
}
