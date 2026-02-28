using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Services.SportsCity;
using Microsoft.AspNetCore.Mvc;

namespace UniVerse.Api.Controllers.SportsCity
{
    [ApiController]
    [Route("api/[controller]")]
    public class PlayersController : ControllerBase
    {
        private readonly IPlayerService _service;

        public PlayersController(IPlayerService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? year = null)
        {
            var players = await _service.GetAllPlayersAsync(year);
            return Ok(players);
        }

        [HttpGet("last-year")]
        public async Task<IActionResult> GetLastYearPlayers()
        {
            var players = await _service.GetLastYearPlayersAsync();
            return Ok(players);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var player = await _service.GetPlayerByIdAsync(id);
            return player == null ? NotFound() : Ok(player);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] PlayerDTO dto)
        {
            var created = await _service.CreatePlayerAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] PlayerDTO dto)
        {
            var updated = await _service.UpdatePlayerAsync(id, dto);
            return updated == null ? NotFound() : Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _service.DeletePlayerAsync(id);
            return success ? NoContent() : NotFound();
        }

        [HttpPost("{id}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            var success = await _service.ApprovePlayerAsync(id);
            return success ? Ok(new { message = "Player approved" }) : NotFound();
        }

        [HttpPost("{id}/points")]
        public async Task<IActionResult> UpdatePoints(int id, [FromBody] int points)
        {
            var success = await _service.UpdatePlayerPointsAsync(id, points);
            return success ? Ok(new { message = "Player points updated" }) : NotFound();
        }
    }
}
