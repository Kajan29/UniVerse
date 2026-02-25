// TODO: Implement EnrollmentService
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class EnrollmentService : IEnrollmentService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<EnrollmentDto>>> GetAllEnrollmentsAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<EnrollmentDto>> EnrollStudentAsync(CreateEnrollmentDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> DropCourseAsync(int enrollmentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<EnrollmentDto>>> GetStudentEnrollmentsAsync(int studentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<EnrollmentDto>>> GetCourseEnrollmentsAsync(int courseId)
    {
        throw new NotImplementedException();
    }
}
