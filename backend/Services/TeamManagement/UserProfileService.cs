using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class UserProfileService : IUserProfileService
{
    private readonly AppDbContext _context;

    public UserProfileService(AppDbContext context)
    {
        _context = context;
    }

    public async Task UpdateProfileAsync(int userId, UpdateProfileDto dto)
    {
        if (userId != dto.ActorUserId)
        {
            throw new InvalidOperationException("Users can only edit their own profile.");
        }

        var user = await _context.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found.");

        var nameParts = dto.Name.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
        user.FirstName = nameParts.Length > 0 ? nameParts[0] : user.FirstName;
        user.LastName = nameParts.Length > 1 ? nameParts[1] : user.LastName;
        user.PhoneNumber = dto.Phone.Trim();

        await _context.SaveChangesAsync();
    }

    public async Task<List<TeamNotificationDto>> GetNotificationsAsync(int userId)
    {
        return await _context.TeamNotifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Select(n => new TeamNotificationDto
            {
                Id = n.Id,
                UserId = n.UserId,
                Message = n.Message,
                IsRead = n.IsRead,
                CreatedAt = n.CreatedAt
            })
            .ToListAsync();
    }

    public async Task MarkNotificationAsReadAsync(int notificationId, int actorUserId)
    {
        var item = await _context.TeamNotifications.FindAsync(notificationId)
            ?? throw new InvalidOperationException("Notification not found.");

        if (item.UserId != actorUserId)
        {
            throw new InvalidOperationException("Cannot update another user's notification.");
        }

        item.IsRead = true;
        await _context.SaveChangesAsync();
    }
}
