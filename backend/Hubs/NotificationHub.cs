using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace UniVerse.Api.Hubs;

[Authorize]
public class NotificationHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var principal = Context.User;

        var userIdClaim = principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal?.FindFirst("sub")?.Value
            ?? principal?.FindFirst("userId")?.Value;

        if (int.TryParse(userIdClaim, out var userId) && userId > 0)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, NotificationGroups.User(userId));
        }

        var roles = principal?.FindAll(ClaimTypes.Role).Select(claim => claim.Value) ?? Enumerable.Empty<string>();
        if (roles.Any(role => string.Equals(role, "admin", StringComparison.OrdinalIgnoreCase)
            || string.Equals(role, "superadmin", StringComparison.OrdinalIgnoreCase)
            || string.Equals(role, "support-agent", StringComparison.OrdinalIgnoreCase)))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, NotificationGroups.Admins);
        }

        await base.OnConnectedAsync();
    }
}