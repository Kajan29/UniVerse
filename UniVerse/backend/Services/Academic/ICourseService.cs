// TODO: Implement ICourseService interface
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface ICourseService
{
    Task<ServiceResult<List<CourseDto>>> GetAllCoursesAsync();
    Task<ServiceResult<CourseDto>> GetCourseByIdAsync(int id);
    Task<ServiceResult<CourseDto>> CreateCourseAsync(CreateCourseDto dto);
    Task<ServiceResult<CourseDto>> UpdateCourseAsync(int id, UpdateCourseDto dto);
    Task<ServiceResult> DeleteCourseAsync(int id);
}
