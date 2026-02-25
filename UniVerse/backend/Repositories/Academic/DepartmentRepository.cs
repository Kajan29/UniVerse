// TODO: Implement DepartmentRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Academic;

namespace UniVerse.Api.Repositories.Academic;

public class DepartmentRepository
{
    private readonly AppDbContext _context;

    public DepartmentRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement CRUD operations for Department
    public async Task<Department?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<Department?> GetByCodeAsync(string code) => throw new NotImplementedException();
    public async Task<List<Department>> GetAllAsync() => throw new NotImplementedException();
    public async Task<Department> CreateAsync(Department department) => throw new NotImplementedException();
    public async Task UpdateAsync(Department department) => throw new NotImplementedException();
    public async Task DeleteAsync(int id) => throw new NotImplementedException();
}
