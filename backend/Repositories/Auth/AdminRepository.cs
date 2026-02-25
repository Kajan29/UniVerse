// TODO: Implement AdminRepository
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

    // TODO: Implement CRUD operations for Admin
    public async Task<Admin?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<Admin?> GetByEmailAsync(string email) => throw new NotImplementedException();
    public async Task<List<Admin>> GetAllAsync() => throw new NotImplementedException();
    public async Task<Admin> CreateAsync(Admin admin) => throw new NotImplementedException();
    public async Task UpdateAsync(Admin admin) => throw new NotImplementedException();
    public async Task DeleteAsync(int id) => throw new NotImplementedException();
}
