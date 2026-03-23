using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.Profile;
using UniVerse.Api.Services.Profile;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProfileController : ControllerBase
{
    private readonly IProfileService _profileService;
    private readonly ILogger<ProfileController> _logger;

    public ProfileController(
        IProfileService profileService,
        ILogger<ProfileController> logger)
    {
        _profileService = profileService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var profile = await _profileService.GetUserProfileAsync(userId);
        if (profile == null)
            return NotFound(new { message = "User not found" });

        return Ok(profile);
    }

    [HttpPut]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var profile = await _profileService.UpdateUserProfileAsync(userId, dto);
        if (profile == null)
            return NotFound(new { message = "User not found" });

        return Ok(new { message = "Profile updated successfully", data = profile });
    }

    [HttpPost("image")]
    public async Task<IActionResult> UploadProfileImage(IFormFile file)
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided" });

        // Validate file type
        var allowedTypes = new[] { "image/jpeg", "image/png", "image/gif", "image/webp" };
        if (!allowedTypes.Contains(file.ContentType.ToLower()))
            return BadRequest(new { message = "Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed." });

        // Validate file size (5MB max)
        if (file.Length > 5 * 1024 * 1024)
            return BadRequest(new { message = "File size exceeds 5MB limit." });

        try
        {
            var imageUrl = await _profileService.UploadProfileImageAsync(userId, file);
            if (imageUrl == null)
                return NotFound(new { message = "User not found" });

            return Ok(new ProfileImageUploadResponse
            {
                ImageUrl = imageUrl,
                Message = "Profile image uploaded successfully"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to upload profile image for user {UserId}", userId);
            return StatusCode(500, new { message = "Failed to upload profile image" });
        }
    }

    [HttpDelete("image")]
    public async Task<IActionResult> DeleteProfileImage()
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var result = await _profileService.DeleteProfileImageAsync(userId);
        if (!result)
            return NotFound(new { message = "User not found" });

        return Ok(new { message = "Profile image deleted successfully" });
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboardSummary()
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var summary = await _profileService.GetDashboardSummaryAsync(userId);
        return Ok(summary);
    }

    [HttpGet("bookings")]
    public async Task<IActionResult> GetBookingHistory([FromQuery] string? type = null)
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var bookings = await _profileService.GetBookingHistoryAsync(userId, type);
        return Ok(bookings);
    }

    [HttpGet("achievements")]
    public async Task<IActionResult> GetAchievements()
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var achievements = await _profileService.GetAchievementsAsync(userId);
        return Ok(achievements);
    }

    [HttpGet("participations")]
    public async Task<IActionResult> GetParticipations()
    {
        var userId = GetUserId();
        if (userId == 0)
            return Unauthorized(new { message = "Invalid token" });

        var participations = await _profileService.GetParticipationsAsync(userId);
        return Ok(participations);
    }

    private int GetUserId()
    {
        var sub = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value
                  ?? User.FindFirst("userId")?.Value;
        return int.TryParse(sub, out var id) ? id : 0;
    }
}
