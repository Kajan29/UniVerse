using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace UniVerse.Api.Services.SportsCity
{
    public class TeamService : ITeamService
    {
        private readonly SportsDbContext _context;

        public TeamService(SportsDbContext context)
        {
            _context = context;
        }

        public async Task<List<TeamDTO>> GetAllTeamsAsync()
        {
            return await _context.Teams
                .Include(t => t.Players)
                .Select(t => new TeamDTO
                {
                    Id = t.Id,
                    Name = t.Name,
                    SportId = t.SportId,
                    IsApproved = t.IsApproved,
                    ApprovedAt = t.ApprovedAt,
                    TotalPoints = t.Players != null ? t.Players.Sum(p => p.Points) : 0,
                    Players = t.Players != null ? t.Players.Select(p => new PlayerDTO
                    {
                        Id = p.Id,
                        FullName = p.FullName,
                        Role = p.Role,
                        TeamId = p.TeamId,
                        Points = p.Points,
                        IsApproved = p.IsApproved,
                        ApprovedAt = p.ApprovedAt
                    }).ToList() : null
                }).ToListAsync();
        }

        public async Task<TeamDTO?> GetTeamByIdAsync(int id)
        {
            var team = await _context.Teams.Include(t => t.Players).FirstOrDefaultAsync(t => t.Id == id);
            if (team == null) return null;

            return new TeamDTO
            {
                Id = team.Id,
                Name = team.Name,
                SportId = team.SportId,
                IsApproved = team.IsApproved,
                ApprovedAt = team.ApprovedAt,
                TotalPoints = team.Players?.Sum(p => p.Points) ?? 0,
                Players = team.Players?.Select(p => new PlayerDTO
                {
                    Id = p.Id,
                    FullName = p.FullName,
                    Role = p.Role,
                    TeamId = p.TeamId,
                    Points = p.Points,
                    IsApproved = p.IsApproved,
                    ApprovedAt = p.ApprovedAt
                }).ToList()
            };
        }

        public async Task<TeamDTO> CreateTeamAsync(TeamDTO dto)
        {
            var team = new Team
            {
                Name = dto.Name,
                SportId = dto.SportId,
                IsApproved = dto.IsApproved,
                ApprovedAt = dto.ApprovedAt
            };
            _context.Teams.Add(team);
            await _context.SaveChangesAsync();
            dto.Id = team.Id;
            return dto;
        }

        public async Task<TeamDTO?> UpdateTeamAsync(int id, TeamDTO dto)
        {
            var team = await _context.Teams.FindAsync(id);
            if (team == null) return null;

            team.Name = dto.Name;
            team.SportId = dto.SportId;
            team.IsApproved = dto.IsApproved;
            team.ApprovedAt = dto.ApprovedAt;

            await _context.SaveChangesAsync();
            return dto;
        }

        public async Task<bool> DeleteTeamAsync(int id)
        {
            var team = await _context.Teams.FindAsync(id);
            if (team == null) return false;

            _context.Teams.Remove(team);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ApproveTeamAsync(int teamId)
        {
            var team = await _context.Teams.Include(t => t.Players).FirstOrDefaultAsync(t => t.Id == teamId);
            if (team == null) return false;

            team.IsApproved = true;
            team.ApprovedAt = DateTime.UtcNow;

            // Optional: Approve all players in team automatically
            if(team.Players != null)
            {
                foreach(var p in team.Players)
                {
                    p.IsApproved = true;
                    p.ApprovedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
            return true;
        }
    }
}
