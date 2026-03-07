using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.SportsBooking;

namespace UniVerse.Api.Repositories.SportsBooking;

public class FacilityRepository
{
    private readonly AppDbContext _context;

    public FacilityRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<Facility>> GetAllAsync(bool includeInactive = false)
    {
        var query = _context.Facilities.AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(f => f.IsActive);
        }
        return await query.OrderBy(f => f.Name).ToListAsync();
    }

    public async Task<Facility?> GetByIdAsync(int id)
    {
        return await _context.Facilities.FindAsync(id);
    }

    public async Task<Facility?> GetByIdWithBookingsAsync(int id)
    {
        return await _context.Facilities
            .Include(f => f.Bookings)
            .FirstOrDefaultAsync(f => f.Id == id);
    }

    public async Task<Facility> CreateAsync(Facility facility)
    {
        _context.Facilities.Add(facility);
        await _context.SaveChangesAsync();
        return facility;
    }

    public async Task<Facility> UpdateAsync(Facility facility)
    {
        facility.UpdatedAt = DateTime.UtcNow;
        _context.Facilities.Update(facility);
        await _context.SaveChangesAsync();
        return facility;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var facility = await GetByIdAsync(id);
        if (facility == null) return false;

        _context.Facilities.Remove(facility);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<Facility>> GetBySportTypeAsync(string sportType)
    {
        return await _context.Facilities
            .Where(f => f.SportType == sportType && f.IsActive)
            .ToListAsync();
    }
}
