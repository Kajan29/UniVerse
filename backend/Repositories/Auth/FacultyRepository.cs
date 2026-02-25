using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class FacultyRepository
{
    private readonly AppDbContext _context;

    public FacultyRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Faculty?> GetByIdAsync(int id)
        => await _context.Faculties.FindAsync(id);

    public async Task<Faculty?> GetByEmailAsync(string email)
        => await _context.Faculties.FirstOrDefaultAsync(f => f.Email == email);

    public async Task<List<Faculty>> GetAllAsync()
        => await _context.Faculties.OrderByDescending(f => f.CreatedAt).ToListAsync();

    public async Task<bool> EmailExistsAsync(string email)
        => await _context.Faculties.AnyAsync(f => f.Email == email);

    public async Task<Faculty> CreateAsync(Faculty faculty)
    {
        _context.Faculties.Add(faculty);
        await _context.SaveChangesAsync();
        return faculty;
    }

    public async Task UpdateAsync(Faculty faculty)
    {
        faculty.UpdatedAt = DateTime.UtcNow;
        _context.Faculties.Update(faculty);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var faculty = await _context.Faculties.FindAsync(id);
        if (faculty != null)
        {
            _context.Faculties.Remove(faculty);
            await _context.SaveChangesAsync();
        }
    }
}
