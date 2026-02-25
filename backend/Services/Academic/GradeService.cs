// TODO: Implement GradeService
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class GradeService : IGradeService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<GradeDto>>> GetCourseGradesAsync(int courseId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<GradeDto>> AddGradeAsync(CreateGradeDto dto, int gradedById)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<GradeDto>> UpdateGradeAsync(int id, UpdateGradeDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<GradeDto>>> GetStudentGradesAsync(int studentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<GPADto>> CalculateGPAAsync(int studentId)
    {
        throw new NotImplementedException();
    }
}
