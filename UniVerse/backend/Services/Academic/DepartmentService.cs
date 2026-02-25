// TODO: Implement DepartmentService
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class DepartmentService : IDepartmentService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<DepartmentDto>>> GetAllDepartmentsAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<DepartmentDto>> GetDepartmentByIdAsync(int id)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<DepartmentDto>> CreateDepartmentAsync(CreateDepartmentDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<DepartmentDto>> UpdateDepartmentAsync(int id, UpdateDepartmentDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> DeleteDepartmentAsync(int id)
    {
        throw new NotImplementedException();
    }
}
