using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.SportsHub;
using UniVerse.Api.Services.SportsHub;

namespace UniVerse.Api.Controllers.SportsCity;

[ApiController]
[Route("api/sports-hub")]
public class SportsHubController : ControllerBase
{
    private readonly ISportsHubService _service;

    public SportsHubController(ISportsHubService service)
    {
        _service = service;
    }

    [HttpGet("sports")]
    public async Task<IActionResult> GetSports()
    {
        return Ok(await _service.GetSportsAsync());
    }

    [HttpGet("sports/{sportId:int}")]
    public async Task<IActionResult> GetSportDetails(int sportId)
    {
        var result = await _service.GetSportDetailsAsync(sportId);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpGet("sports/{sportId:int}/teams")]
    public async Task<IActionResult> GetTeamsBySport(int sportId)
    {
        return Ok(await _service.GetTeamsBySportAsync(sportId));
    }

    [HttpGet("matches/{matchId:int}")]
    public async Task<IActionResult> GetMatchDetails(int matchId)
    {
        var result = await _service.GetMatchDetailsAsync(matchId);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpGet("teams/{teamId:int}")]
    public async Task<IActionResult> GetTeamDetails(int teamId)
    {
        var result = await _service.GetTeamDetailsAsync(teamId);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpGet("players/{playerId:int}/performance")]
    public async Task<IActionResult> GetPlayerPerformance(int playerId)
    {
        var result = await _service.GetPlayerPerformanceAsync(playerId);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpPost("sports")]
    public async Task<IActionResult> CreateSport([FromBody] CreateSportRequest request)
    {
        var result = await _service.CreateSportAsync(request);
        return Created($"/api/sports-hub/sports/{result.Id}", result);
    }

    [HttpPost("teams")]
    public async Task<IActionResult> CreateTeam([FromBody] CreateTeamRequest request)
    {
        var result = await _service.CreateTeamAsync(request);
        return Ok(result);
    }

    [HttpPost("players")]
    public async Task<IActionResult> CreatePlayer([FromBody] CreatePlayerRequest request)
    {
        var result = await _service.CreatePlayerAsync(request);
        return Ok(result);
    }

    [HttpPost("matches")]
    public async Task<IActionResult> CreateMatch([FromBody] CreateMatchRequest request)
    {
        var result = await _service.CreateMatchAsync(request);
        return Ok(result);
    }

    [HttpPost("player-stats")]
    public async Task<IActionResult> UpsertPlayerStat([FromBody] UpsertPlayerStatRequest request)
    {
        var result = await _service.UpsertPlayerStatAsync(request);
        return Ok(result);
    }
}
