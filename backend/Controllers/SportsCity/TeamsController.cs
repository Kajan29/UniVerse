using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Services.SportsCity;
using Microsoft.AspNetCore.Mvc;

namespace UniVerse.Api.Controllers.SportsCity
{
    [ApiController]
    [Route("api/[controller]")]
    public class TeamsController : ControllerBase
    {
        private readonly ITeamService _service;

        public TeamsController(ITeamService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _service.GetAllTeamsAsync());

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var team = await _service.GetTeamByIdAsync(id);
            return team == null ? NotFound() : Ok(team);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] TeamDTO dto)
        {
            var created = await _service.CreateTeamAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] TeamDTO dto)
        {
            var updated = await _service.UpdateTeamAsync(id, dto);
            return updated == null ? NotFound() : Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _service.DeleteTeamAsync(id);
            return success ? NoContent() : NotFound();
        }

        [HttpPost("{id}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            var success = await _service.ApproveTeamAsync(id);
            return success ? Ok(new { message = "Team approved" }) : NotFound();
        }
    }
}
