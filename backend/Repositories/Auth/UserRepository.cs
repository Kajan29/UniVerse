using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class UserRepository
{
    private readonly AppDbContext _context;

    public UserRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<User?> GetByIdAsync(int id)
        => await _context.Users.FindAsync(id);

    public async Task<User?> GetByEmailAsync(string email)
        => await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

    public async Task<User?> GetByUsernameAsync(string username)
        => await _context.Users.FirstOrDefaultAsync(u => u.Username == username);

    public async Task<User?> GetByEmailOrUsernameAsync(string identifier)
    {
        return await _context.Users
            .FirstOrDefaultAsync(u => u.Email == identifier || u.Username == identifier);
    }

    public async Task<User?> GetByEmailOrUsernameWithMembershipsAsync(string identifier)
    {
        return await _context.Users
            .Include(u => u.ClubMemberships)
            .FirstOrDefaultAsync(u => u.Email == identifier || u.Username == identifier);
    }

    public async Task<List<User>> GetAllAsync()
        => await _context.Users.OrderByDescending(u => u.CreatedAt).ToListAsync();

    public async Task<List<User>> GetAllWithMembershipsAsync()
        => await _context.Users
            .Include(u => u.ClubMemberships)
            .OrderByDescending(u => u.CreatedAt)
            .ToListAsync();

    public async Task<List<User>> GetByRoleAsync(string role)
        => await _context.Users.Where(u => u.Role == role).OrderByDescending(u => u.CreatedAt).ToListAsync();

    public async Task<bool> EmailExistsAsync(string email)
        => await _context.Users.AnyAsync(u => u.Email == email);

    /// <summary>
    /// Check if email exists in either User or Admin table (cross-table check)
    /// </summary>
    public async Task<bool> EmailExistsGloballyAsync(string email)
    {
        var emailLower = email.ToLowerInvariant().Trim();
        var existsInUsers = await _context.Users.AnyAsync(u => u.Email == emailLower);
        if (existsInUsers) return true;
        
        var existsInAdmins = await _context.Admins.AnyAsync(a => a.Email == emailLower);
        return existsInAdmins;
    }

    public async Task<bool> UsernameExistsAsync(string username)
        => await _context.Users.AnyAsync(u => u.Username == username);

    public async Task<User?> GetByEmailVerificationTokenAsync(string token)
        => await _context.Users.FirstOrDefaultAsync(u => u.EmailVerificationToken == token);

    public async Task<int> CountAsync()
        => await _context.Users.CountAsync();

    public async Task<int> CountByRoleAsync(string role)
        => await _context.Users.CountAsync(u => u.Role == role);

    public async Task<User> CreateAsync(User user)
    {
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        return user;
    }

    public async Task UpdateAsync(User user)
    {
        user.UpdatedAt = DateTime.UtcNow;
        _context.Users.Update(user);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var user = await GetByIdAsync(id);
        if (user != null)
        {
            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
        }
    }
}
