using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.Services.TeamManagement;

namespace UniVerse.Api.Controllers.TeamManagement;

[ApiController]
[Route("api/team-management/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly IUserProfileService _profileService;

    public NotificationsController(IUserProfileService profileService)
    {
        _profileService = profileService;
    }

    [HttpGet("user/{userId:int}")]
    public async Task<IActionResult> GetForUser(int userId)
    {
        return Ok(await _profileService.GetNotificationsAsync(userId));
    }

    [HttpPut("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id, [FromQuery] int actorUserId)
    {
        try
        {
            await _profileService.MarkNotificationAsReadAsync(id, actorUserId);
            return Ok(new { message = "Notification marked as read." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
