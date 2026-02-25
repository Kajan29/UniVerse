// TODO: Implement IFacultyService interface
using UniVerse.Api.DTOs.Faculty;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface IFacultyService
{
    Task<ServiceResult<List<FacultyDto>>> GetAllFacultyAsync();
    Task<ServiceResult<FacultyDto>> GetFacultyByIdAsync(int id);
    Task<ServiceResult<FacultyDto>> CreateFacultyAsync(CreateFacultyDto dto);
    Task<ServiceResult<FacultyDto>> UpdateFacultyAsync(int id, UpdateFacultyDto dto);
    Task<ServiceResult> DeleteFacultyAsync(int id);
}
