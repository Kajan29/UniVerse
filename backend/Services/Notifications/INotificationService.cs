using UniVerse.Api.DTOs.Notifications;

namespace UniVerse.Api.Services.Notifications;

public interface INotificationService
{
    Task NotifyAdminsAsync(NotificationMessageDto notification, CancellationToken cancellationToken = default);
    Task NotifyUserAsync(int userId, NotificationMessageDto notification, CancellationToken cancellationToken = default);
}