// TODO: Implement FacultyService
using UniVerse.Api.DTOs.Faculty;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class FacultyService : IFacultyService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<FacultyDto>>> GetAllFacultyAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<FacultyDto>> GetFacultyByIdAsync(int id)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<FacultyDto>> CreateFacultyAsync(CreateFacultyDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<FacultyDto>> UpdateFacultyAsync(int id, UpdateFacultyDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> DeleteFacultyAsync(int id)
    {
        throw new NotImplementedException();
    }
}
