using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/team-management/announcements")]
public class AnnouncementsController : ControllerBase
{
    private readonly IAnnouncementService _service;

    public AnnouncementsController(IAnnouncementService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAnnouncementDto dto)
    {
        try
        {
            return Ok(await _service.CreateAsync(dto));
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
            return Ok(await _service.GetTeamAnnouncementsAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }
}
