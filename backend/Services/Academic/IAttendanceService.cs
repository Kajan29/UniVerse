// TODO: Implement IAttendanceService interface
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface IAttendanceService
{
    Task<ServiceResult<List<AttendanceDto>>> GetCourseAttendanceAsync(int courseId, DateTime? date);
    Task<ServiceResult> MarkAttendanceAsync(MarkAttendanceDto dto, int markedById);
    Task<ServiceResult> UpdateAttendanceAsync(int id, string status, string? remarks);
    Task<ServiceResult<List<AttendanceDto>>> GetStudentAttendanceAsync(int studentId);
    Task<ServiceResult<List<AttendanceReportDto>>> GetAttendanceReportAsync(int courseId);
}
