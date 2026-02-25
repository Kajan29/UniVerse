// TODO: Implement StudentRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class StudentRepository
{
    private readonly AppDbContext _context;

    public StudentRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement CRUD operations for Student
    public async Task<Student?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<Student?> GetByEmailAsync(string email) => throw new NotImplementedException();
    public async Task<List<Student>> GetAllAsync() => throw new NotImplementedException();
    public async Task<Student> CreateAsync(Student student) => throw new NotImplementedException();
    public async Task UpdateAsync(Student student) => throw new NotImplementedException();
    public async Task DeleteAsync(int id) => throw new NotImplementedException();
}
