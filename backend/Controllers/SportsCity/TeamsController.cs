using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Services.SportsCity;
using UniVerse.Api.Data;
using UniVerse.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace UniVerse.Api.Controllers.SportsCity
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TeamsController : ControllerBase
    {
        private readonly ITeamService _service;
        private readonly AppDbContext _context;

        public TeamsController(ITeamService service, AppDbContext context)
        {
            _service = service;
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var allowed = await EnsureSportsMemberOrAdminAsync();
            if (allowed is not null) return allowed;

            return Ok(await _service.GetAllTeamsAsync());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var allowed = await EnsureSportsMemberOrAdminAsync();
            if (allowed is not null) return allowed;

            var team = await _service.GetTeamByIdAsync(id);
            return team == null ? NotFound() : Ok(team);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] TeamDTO dto)
        {
            var allowed = await EnsureSportsLeaderOrAdminAsync();
            if (allowed is not null) return allowed;

            var created = await _service.CreateTeamAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] TeamDTO dto)
        {
            var allowed = await EnsureSportsLeaderOrAdminAsync();
            if (allowed is not null) return allowed;

            var updated = await _service.UpdateTeamAsync(id, dto);
            return updated == null ? NotFound() : Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var allowed = await EnsureSportsLeaderOrAdminAsync();
            if (allowed is not null) return allowed;

            var success = await _service.DeleteTeamAsync(id);
            return success ? NoContent() : NotFound();
        }

        [HttpPost("{id}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            var allowed = await EnsureSportsLeaderOrAdminAsync();
            if (allowed is not null) return allowed;

            var success = await _service.ApproveTeamAsync(id);
            return success ? Ok(new { message = "Team approved" }) : NotFound();
        }

        private int GetUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
            return claim != null ? int.Parse(claim.Value) : 0;
        }

        private bool IsAdminRole()
        {
            return User.IsInRole("admin") || User.IsInRole("superadmin");
        }

        private async Task<IActionResult?> EnsureSportsMemberOrAdminAsync()
        {
            if (IsAdminRole()) return null;

            var userId = GetUserId();
            if (userId <= 0) return Unauthorized(new { message = "Invalid user context." });

            var isMember = await _context.ClubMemberships.AnyAsync(m =>
                m.UserId == userId && m.IsActive && m.ClubType == Clubs.SportsClub);

            return isMember ? null : Forbid();
        }

        private async Task<IActionResult?> EnsureSportsLeaderOrAdminAsync()
        {
            if (IsAdminRole()) return null;

            var userId = GetUserId();
            if (userId <= 0) return Unauthorized(new { message = "Invalid user context." });

            var canAccess = await _context.ClubMemberships.AnyAsync(m =>
                m.UserId == userId &&
                m.IsActive &&
                m.ClubType == Clubs.SportsClub &&
                (m.Position == ClubPositions.President ||
                 m.Position == ClubPositions.VicePresident ||
                 m.Position == ClubPositions.Secretary ||
                 m.Position == ClubPositions.Treasurer));

            return canAccess ? null : Forbid();
        }
    }
}
