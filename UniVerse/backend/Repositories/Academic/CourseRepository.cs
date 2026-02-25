// TODO: Implement CourseRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Academic;

namespace UniVerse.Api.Repositories.Academic;

public class CourseRepository
{
    private readonly AppDbContext _context;

    public CourseRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement CRUD operations for Course
    public async Task<Course?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Course>> GetAllAsync() => throw new NotImplementedException();
    public async Task<List<Course>> GetByDepartmentAsync(int departmentId) => throw new NotImplementedException();
    public async Task<List<Course>> GetByFacultyAsync(int facultyId) => throw new NotImplementedException();
    public async Task<Course> CreateAsync(Course course) => throw new NotImplementedException();
    public async Task UpdateAsync(Course course) => throw new NotImplementedException();
    public async Task DeleteAsync(int id) => throw new NotImplementedException();
}
