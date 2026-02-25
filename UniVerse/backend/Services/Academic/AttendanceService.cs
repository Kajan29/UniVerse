// TODO: Implement AttendanceService
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class AttendanceService : IAttendanceService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<AttendanceDto>>> GetCourseAttendanceAsync(int courseId, DateTime? date)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> MarkAttendanceAsync(MarkAttendanceDto dto, int markedById)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> UpdateAttendanceAsync(int id, string status, string? remarks)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<AttendanceDto>>> GetStudentAttendanceAsync(int studentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<AttendanceReportDto>>> GetAttendanceReportAsync(int courseId)
    {
        throw new NotImplementedException();
    }
}
