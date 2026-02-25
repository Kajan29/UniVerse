// TODO: Implement IDepartmentService interface
using UniVerse.Api.DTOs.Academic;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface IDepartmentService
{
    Task<ServiceResult<List<DepartmentDto>>> GetAllDepartmentsAsync();
    Task<ServiceResult<DepartmentDto>> GetDepartmentByIdAsync(int id);
    Task<ServiceResult<DepartmentDto>> CreateDepartmentAsync(CreateDepartmentDto dto);
    Task<ServiceResult<DepartmentDto>> UpdateDepartmentAsync(int id, UpdateDepartmentDto dto);
    Task<ServiceResult> DeleteDepartmentAsync(int id);
}
