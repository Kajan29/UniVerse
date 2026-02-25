// TODO: Implement GradeRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Academic;

namespace UniVerse.Api.Repositories.Academic;

public class GradeRepository
{
    private readonly AppDbContext _context;

    public GradeRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for Grade
    public async Task<Grade?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Grade>> GetByStudentAsync(int studentId) => throw new NotImplementedException();
    public async Task<List<Grade>> GetByCourseAsync(int courseId) => throw new NotImplementedException();
    public async Task<Grade> CreateAsync(Grade grade) => throw new NotImplementedException();
    public async Task UpdateAsync(Grade grade) => throw new NotImplementedException();
}
