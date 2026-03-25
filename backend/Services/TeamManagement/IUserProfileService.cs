using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IUserProfileService
{
    Task UpdateProfileAsync(int userId, UpdateProfileDto dto);
    Task<List<TeamNotificationDto>> GetNotificationsAsync(int userId);
    Task MarkNotificationAsReadAsync(int notificationId, int actorUserId);
}
