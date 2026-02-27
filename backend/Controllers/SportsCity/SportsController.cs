using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Services.SportsCity;
using Microsoft.AspNetCore.Mvc;

namespace UniVerse.Api.Controllers.SportsCity
{
    [ApiController]
    [Route("api/[controller]")]
    public class SportsController : ControllerBase
    {
        private readonly ISportsService _service;

        public SportsController(ISportsService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var sports = await _service.GetAllSportsAsync();
            return Ok(sports);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var sport = await _service.GetSportByIdAsync(id);
            return sport == null ? NotFound() : Ok(sport);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SportDTO dto)
        {
            var created = await _service.CreateSportAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] SportDTO dto)
        {
            var updated = await _service.UpdateSportAsync(id, dto);
            return updated == null ? NotFound() : Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _service.DeleteSportAsync(id);
            return success ? NoContent() : NotFound();
        }
    }
}
