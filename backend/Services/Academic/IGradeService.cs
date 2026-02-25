// TODO: Implement IGradeService interface
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface IGradeService
{
    Task<ServiceResult<List<GradeDto>>> GetCourseGradesAsync(int courseId);
    Task<ServiceResult<GradeDto>> AddGradeAsync(CreateGradeDto dto, int gradedById);
    Task<ServiceResult<GradeDto>> UpdateGradeAsync(int id, UpdateGradeDto dto);
    Task<ServiceResult<List<GradeDto>>> GetStudentGradesAsync(int studentId);
    Task<ServiceResult<GPADto>> CalculateGPAAsync(int studentId);
}
