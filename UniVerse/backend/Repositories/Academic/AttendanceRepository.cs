// TODO: Implement AttendanceRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Academic;

namespace UniVerse.Api.Repositories.Academic;

public class AttendanceRepository
{
    private readonly AppDbContext _context;

    public AttendanceRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for Attendance
    public async Task<Attendance?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Attendance>> GetByStudentAsync(int studentId) => throw new NotImplementedException();
    public async Task<List<Attendance>> GetByCourseAsync(int courseId, DateTime? date) => throw new NotImplementedException();
    public async Task<Attendance> CreateAsync(Attendance attendance) => throw new NotImplementedException();
    public async Task CreateBulkAsync(List<Attendance> attendances) => throw new NotImplementedException();
    public async Task UpdateAsync(Attendance attendance) => throw new NotImplementedException();
}
