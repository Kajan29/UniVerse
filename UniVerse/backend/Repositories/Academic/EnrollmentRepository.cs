// TODO: Implement EnrollmentRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Academic;

namespace UniVerse.Api.Repositories.Academic;

public class EnrollmentRepository
{
    private readonly AppDbContext _context;

    public EnrollmentRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for Enrollment
    public async Task<Enrollment?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Enrollment>> GetByStudentAsync(int studentId) => throw new NotImplementedException();
    public async Task<List<Enrollment>> GetByCourseAsync(int courseId) => throw new NotImplementedException();
    public async Task<Enrollment> CreateAsync(Enrollment enrollment) => throw new NotImplementedException();
    public async Task UpdateAsync(Enrollment enrollment) => throw new NotImplementedException();
    public async Task<bool> IsEnrolledAsync(int studentId, int courseId) => throw new NotImplementedException();
}
