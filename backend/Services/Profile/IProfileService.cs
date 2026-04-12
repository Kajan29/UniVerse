using UniVerse.Api.DTOs.Profile;

namespace UniVerse.Api.Services.Profile;

public interface IProfileService
{
    Task<UserProfileDto?> GetUserProfileAsync(int userId);
    Task<UserProfileDto?> UpdateUserProfileAsync(int userId, UpdateProfileDto dto);
    Task<string?> UploadProfileImageAsync(int userId, IFormFile file);
    Task<bool> DeleteProfileImageAsync(int userId);
    Task<ProfileDashboardSummaryDto> GetDashboardSummaryAsync(int userId);
    Task<List<BookingHistoryDto>> GetBookingHistoryAsync(int userId, string? bookingType = null);
    Task<List<UserAchievementDto>> GetAchievementsAsync(int userId);
    Task<List<UserParticipationDto>> GetParticipationsAsync(int userId);
}
