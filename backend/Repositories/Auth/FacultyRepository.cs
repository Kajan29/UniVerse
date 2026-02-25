// TODO: Implement FacultyRepository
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

    // TODO: Implement CRUD operations for Faculty
    public async Task<Faculty?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<Faculty?> GetByEmailAsync(string email) => throw new NotImplementedException();
    public async Task<List<Faculty>> GetAllAsync() => throw new NotImplementedException();
    public async Task<Faculty> CreateAsync(Faculty faculty) => throw new NotImplementedException();
    public async Task UpdateAsync(Faculty faculty) => throw new NotImplementedException();
    public async Task DeleteAsync(int id) => throw new NotImplementedException();
}
