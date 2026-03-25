using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/team-management/teams")]
public class TeamsController : ControllerBase
{
    private readonly ITeamService _teamService;

    public TeamsController(ITeamService teamService)
    {
        _teamService = teamService;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTeamDto dto)
    {
        try
        {
            var result = await _teamService.CreateTeamAsync(dto);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetMine([FromQuery] int actorUserId)
        {
        return Ok(await _teamService.GetTeamsForUserAsync(actorUserId));
    }

    [HttpGet("all")]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _teamService.GetAllTeamsAsync());
    }

    [HttpGet("{teamId:int}")]
    public async Task<IActionResult> GetById(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            var item = await _teamService.GetTeamByIdAsync(teamId, actorUserId);
            return item == null ? NotFound() : Ok(item);
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    [HttpGet("{teamId:int}/members")]
    public async Task<IActionResult> Members(int teamId, [FromQuery] int actorUserId)
    {
        try
        {
            return Ok(await _teamService.GetTeamMembersAsync(teamId, actorUserId));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
    }

    [HttpGet("/api/team/{teamId:int}/members")]
    public async Task<IActionResult> MembersAlias(int teamId, [FromQuery] int actorUserId)
    {
        return await Members(teamId, actorUserId);
    }

    [HttpPost("{teamId:int}/members")]
    public async Task<IActionResult> AddMember(int teamId, [FromBody] AddMemberDto dto)
    {
        try
        {
            await _teamService.AddMemberAsync(teamId, dto);
            return Ok(new { message = "Member added." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{teamId:int}/members/{userId:int}")]
    public async Task<IActionResult> RemoveMember(int teamId, int userId, [FromQuery] int actorUserId)
    {
        try
        {
            await _teamService.RemoveMemberAsync(teamId, userId, actorUserId);
            return Ok(new { message = "Member removed." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{teamId:int}/captain")]
    public async Task<IActionResult> AssignCaptain(int teamId, [FromBody] AssignTeamRoleDto dto)
    {
        try
        {
            await _teamService.AssignCaptainAsync(teamId, dto);
            return Ok(new { message = "Captain assigned." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{teamId:int}/coach")]
    public async Task<IActionResult> AssignCoach(int teamId, [FromBody] AssignTeamRoleDto dto)
    {
        try
        {
            await _teamService.AssignCoachAsync(teamId, dto);
            return Ok(new { message = "Coach assigned." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
