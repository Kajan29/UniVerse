using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Admin;

public interface IUserManagementService
{
    Task<ServiceResult<UserListDto>> CreateStudentAsync(AdminCreateStudentDto dto, int adminId);
    Task<ServiceResult<BulkImportPreviewDto>> PreviewBulkImportAsync(Stream fileStream, string fileName);
    Task<ServiceResult<BulkImportResultDto>> BulkImportStudentsAsync(Stream fileStream, string fileName, int adminId);
    Task<ServiceResult<List<UserListDto>>> GetAllUsersAsync();
    Task<ServiceResult<UserListDto>> GetUserByIdAsync(int id, string userType);
    Task<ServiceResult> DeactivateUserAsync(int id, string userType, int adminId);
    Task<ServiceResult> ActivateUserAsync(int id, string userType, int adminId);
    Task<ServiceResult> DeleteUserAsync(int id, string userType, int adminId);
    Task<ServiceResult<DashboardStatsDto>> GetDashboardStatsAsync();
}
