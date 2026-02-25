using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class AdminRepository
{
    private readonly AppDbContext _context;

    public AdminRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Admin?> GetByIdAsync(int id)
        => await _context.Admins.FindAsync(id);

    public async Task<Admin?> GetByEmailAsync(string email)
        => await _context.Admins.FirstOrDefaultAsync(a => a.Email == email);

    public async Task<List<Admin>> GetAllAsync()
        => await _context.Admins.OrderByDescending(a => a.CreatedAt).ToListAsync();

    public async Task<bool> AnyExistsAsync()
        => await _context.Admins.AnyAsync();

    public async Task<bool> EmailExistsAsync(string email)
        => await _context.Admins.AnyAsync(a => a.Email == email);

    public async Task<Admin> CreateAsync(Admin admin)
    {
        _context.Admins.Add(admin);
        await _context.SaveChangesAsync();
        return admin;
    }

    public async Task UpdateAsync(Admin admin)
    {
        admin.UpdatedAt = DateTime.UtcNow;
        _context.Admins.Update(admin);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var admin = await _context.Admins.FindAsync(id);
        if (admin != null)
        {
            _context.Admins.Remove(admin);
            await _context.SaveChangesAsync();
        }
    }
}
