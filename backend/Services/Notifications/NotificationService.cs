using Microsoft.AspNetCore.SignalR;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.Hubs;

namespace UniVerse.Api.Services.Notifications;

public class NotificationService : INotificationService
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public NotificationService(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public Task NotifyAdminsAsync(NotificationMessageDto notification, CancellationToken cancellationToken = default)
    {
        return _hubContext.Clients.Group(NotificationGroups.Admins)
            .SendAsync("ReceiveNotification", notification, cancellationToken);
    }

    public Task NotifyUserAsync(int userId, NotificationMessageDto notification, CancellationToken cancellationToken = default)
    {
        return _hubContext.Clients.Group(NotificationGroups.User(userId))
            .SendAsync("ReceiveNotification", notification, cancellationToken);
    }
}