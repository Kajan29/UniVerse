using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.Services.CricketLive;

namespace UniVerse.Api.Controllers.SportsCity;

[ApiController]
[Route("api/cricket-live")]
public class CricketLiveController : ControllerBase
{
    private readonly ICricketLiveService _service;

    public CricketLiveController(ICricketLiveService service)
    {
        _service = service;
    }

    [HttpGet("live-matches")]
    public async Task<IActionResult> GetLiveMatches(
        [FromQuery] string? sourceType,
        [FromQuery] string? sourceId,
        CancellationToken cancellationToken)
    {
        var matches = await _service.GetLiveMatchesAsync(sourceType, sourceId, cancellationToken);
        return Ok(matches);
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard(
        [FromQuery] string? sourceType,
        [FromQuery] string? sourceId,
        CancellationToken cancellationToken)
    {
        var dashboard = await _service.GetDashboardAsync(sourceType, sourceId, cancellationToken);
        return Ok(dashboard);
    }

    [HttpGet("matches/{matchId}")]
    public async Task<IActionResult> GetMatchDetails(string matchId, CancellationToken cancellationToken)
    {
        var details = await _service.GetMatchDetailsAsync(matchId, cancellationToken);
        return details == null ? NotFound(new { message = "Match not found." }) : Ok(details);
    }

    [HttpGet("upcoming-matches")]
    public async Task<IActionResult> GetUpcomingMatches(
        [FromQuery] string? sourceType,
        [FromQuery] string? sourceId,
        CancellationToken cancellationToken)
    {
        var matches = await _service.GetUpcomingMatchesAsync(sourceType, sourceId, cancellationToken);
        return Ok(matches);
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string query, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(query) || query.Trim().Length < 2)
        {
            return BadRequest(new { message = "Please provide at least 2 characters to search." });
        }

        var result = await _service.SearchTeamsAndPlayersAsync(query, cancellationToken);
        return Ok(result);
    }
}
