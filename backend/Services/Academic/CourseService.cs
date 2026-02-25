// TODO: Implement CourseService
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class CourseService : ICourseService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<CourseDto>>> GetAllCoursesAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<CourseDto>> GetCourseByIdAsync(int id)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<CourseDto>> CreateCourseAsync(CreateCourseDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<CourseDto>> UpdateCourseAsync(int id, UpdateCourseDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> DeleteCourseAsync(int id)
    {
        throw new NotImplementedException();
    }
}
