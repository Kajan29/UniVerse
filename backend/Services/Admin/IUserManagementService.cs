using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Admin;

public interface IUserManagementService
{
    Task<ServiceResult<UserListDto>> CreateUserAsync(AdminCreateUserDto dto, int adminId);
    Task<ServiceResult<List<UserListDto>>> GetAllUsersAsync(string? role = null, bool? isActive = null);
    Task<ServiceResult<UserListDto>> GetUserByIdAsync(int userId);
    Task<ServiceResult> UpdateUserStatusAsync(int userId, bool isActive, int adminId);
    Task<ServiceResult> UpdateUserRoleAsync(int userId, string role, int adminId);
    Task<ServiceResult> DeleteUserAsync(int userId, int adminId);
    Task<ServiceResult<DashboardStatsDto>> GetDashboardStatsAsync();
}
