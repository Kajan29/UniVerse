using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace UniVerse.Api.Services.SportsCity
{
    public class SportsService : ISportsService
    {
        private readonly SportsDbContext _context;

        public SportsService(SportsDbContext context)
        {
            _context = context;
        }

        public async Task<List<SportDTO>> GetAllSportsAsync()
        {
            return await _context.Sports
                .Select(s => new SportDTO { Id = s.Id, Name = s.Name, Description = s.Description })
                .ToListAsync();
        }

        public async Task<SportDTO?> GetSportByIdAsync(int id)
        {
            var sport = await _context.Sports.FindAsync(id);
            if (sport == null) return null;

            return new SportDTO { Id = sport.Id, Name = sport.Name, Description = sport.Description };
        }

        public async Task<SportDTO> CreateSportAsync(SportDTO dto)
        {
            var sport = new Sport { Name = dto.Name, Description = dto.Description };
            _context.Sports.Add(sport);
            await _context.SaveChangesAsync();
            dto.Id = sport.Id;
            return dto;
        }

        public async Task<SportDTO?> UpdateSportAsync(int id, SportDTO dto)
        {
            var sport = await _context.Sports.FindAsync(id);
            if (sport == null) return null;

            sport.Name = dto.Name;
            sport.Description = dto.Description;

            await _context.SaveChangesAsync();
            return dto;
        }

        public async Task<bool> DeleteSportAsync(int id)
        {
            var sport = await _context.Sports.FindAsync(id);
            if (sport == null) return false;

            _context.Sports.Remove(sport);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
