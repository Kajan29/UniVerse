// TODO: Implement IEnrollmentService interface
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface IEnrollmentService
{
    Task<ServiceResult<List<EnrollmentDto>>> GetAllEnrollmentsAsync();
    Task<ServiceResult<EnrollmentDto>> EnrollStudentAsync(CreateEnrollmentDto dto);
    Task<ServiceResult> DropCourseAsync(int enrollmentId);
    Task<ServiceResult<List<EnrollmentDto>>> GetStudentEnrollmentsAsync(int studentId);
    Task<ServiceResult<List<EnrollmentDto>>> GetCourseEnrollmentsAsync(int courseId);
}
