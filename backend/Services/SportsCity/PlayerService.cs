using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace UniVerse.Api.Services.SportsCity
{
    public class PlayerService : IPlayerService
    {
        private readonly SportsDbContext _context;

        public PlayerService(SportsDbContext context)
        {
            _context = context;
        }

        public async Task<List<PlayerDTO>> GetAllPlayersAsync(int? year = null)
        {
            var query = _context.Players.AsQueryable();

            if (year.HasValue)
            {
                query = query.Where(p => p.CreatedAt.Year == year.Value);
            }

            return await query
                .Select(p => new PlayerDTO
                {
                    Id = p.Id,
                    FullName = p.FullName,
                    Role = p.Role,
                    TeamId = p.TeamId,
                    Points = p.Points,
                    IsApproved = p.IsApproved,
                    ApprovedAt = p.ApprovedAt
                }).ToListAsync();
        }

        public async Task<PlayerDTO?> GetPlayerByIdAsync(int id)
        {
            var player = await _context.Players.FindAsync(id);
            if (player == null) return null;

            return new PlayerDTO
            {
                Id = player.Id,
                FullName = player.FullName,
                Role = player.Role,
                TeamId = player.TeamId,
                Points = player.Points,
                IsApproved = player.IsApproved,
                ApprovedAt = player.ApprovedAt
            };
        }

        public async Task<PlayerDTO> CreatePlayerAsync(PlayerDTO dto)
        {
            var player = new Player
            {
                FullName = dto.FullName,
                Role = dto.Role,
                TeamId = dto.TeamId,
                Points = dto.Points,
                IsApproved = dto.IsApproved,
                ApprovedAt = dto.ApprovedAt,
                CreatedAt = DateTime.UtcNow
            };
            _context.Players.Add(player);
            await _context.SaveChangesAsync();
            dto.Id = player.Id;
            return dto;
        }

        public async Task<PlayerDTO?> UpdatePlayerAsync(int id, PlayerDTO dto)
        {
            var player = await _context.Players.FindAsync(id);
            if (player == null) return null;

            player.FullName = dto.FullName;
            player.Role = dto.Role;
            player.TeamId = dto.TeamId;
            player.Points = dto.Points;
            player.IsApproved = dto.IsApproved;
            player.ApprovedAt = dto.ApprovedAt;
            player.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return dto;
        }

        public async Task<bool> DeletePlayerAsync(int id)
        {
            var player = await _context.Players.FindAsync(id);
            if (player == null) return false;

            _context.Players.Remove(player);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ApprovePlayerAsync(int playerId)
        {
            var player = await _context.Players.FindAsync(playerId);
            if (player == null) return false;

            player.IsApproved = true;
            player.ApprovedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> UpdatePlayerPointsAsync(int playerId, int points)
        {
            var player = await _context.Players.FindAsync(playerId);
            if (player == null) return false;

            player.Points = points;
            player.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<PlayerDTO>> GetLastYearPlayersAsync()
        {
            var lastYear = DateTime.UtcNow.Year - 1;
            var players = await _context.Players
                .Where(p => p.CreatedAt.Year == lastYear)
                .Select(p => new PlayerDTO
                {
                    Id = p.Id,
                    FullName = p.FullName,
                    Role = p.Role,
                    TeamId = p.TeamId,
                    Points = p.Points,
                    IsApproved = p.IsApproved,
                    ApprovedAt = p.ApprovedAt
                })
                .ToListAsync();

            return players;
        }
    }
}
