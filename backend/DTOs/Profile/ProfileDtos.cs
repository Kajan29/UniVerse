using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Profile;

public class UserProfileDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Department { get; set; }
    public string? StudentId { get; set; }
    public string? Bio { get; set; }
    public string? ProfileImageUrl { get; set; }
    public string Role { get; set; } = string.Empty;
    public string UserType { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public List<ClubMembershipDetailDto> ClubMemberships { get; set; } = new();
}

public class ClubMembershipDetailDto
{
    public int ClubId { get; set; }
    public string ClubName { get; set; } = string.Empty;
    public string ClubType { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
    public string PositionDisplayName { get; set; } = string.Empty;
    public bool IsLeadership { get; set; }
    public DateTime JoinedAt { get; set; }
}

public class UpdateProfileDto : IValidatableObject
{
    [StringLength(50)]
    public string? FirstName { get; set; }

    [StringLength(50)]
    public string? LastName { get; set; }

    [Phone]
    [StringLength(20)]
    public string? PhoneNumber { get; set; }

    [StringLength(200)]
    public string? Address { get; set; }

    public DateTime? DateOfBirth { get; set; }

    [StringLength(20)]
    public string? Gender { get; set; }

    [StringLength(100)]
    public string? Department { get; set; }

    [StringLength(500)]
    public string? Bio { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (DateOfBirth is null)
        {
            yield break;
        }

        var dateOnly = DateOfBirth.Value.Date;
        var today = DateTime.UtcNow.Date;
        var minDate = new DateTime(1900, 1, 1);

        if (dateOnly > today)
        {
            yield return new ValidationResult(
                "Date of birth cannot be in the future.",
                new[] { nameof(DateOfBirth) });
        }

        if (dateOnly < minDate)
        {
            yield return new ValidationResult(
                "Date of birth cannot be before 1900-01-01.",
                new[] { nameof(DateOfBirth) });
        }
    }
}

public class ProfileImageUploadResponse
{
    public string ImageUrl { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

public class UserAchievementDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Type { get; set; } = string.Empty;
    public string? ClubName { get; set; }
    public DateTime AchievedAt { get; set; }
    public string? BadgeIcon { get; set; }
}

public class UserParticipationDto
{
    public int Id { get; set; }
    public string EventName { get; set; } = string.Empty;
    public string EventType { get; set; } = string.Empty;
    public string? ClubName { get; set; }
    public string Role { get; set; } = string.Empty;
    public DateTime EventDate { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class BookingHistoryDto
{
    public int Id { get; set; }
    public string BookingType { get; set; } = string.Empty;
    public string FacilityName { get; set; } = string.Empty;
    public DateTime BookingDate { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? SeatNumber { get; set; }
    public string? Notes { get; set; }
}

public class ProfileDashboardSummaryDto
{
    public int TotalClubMemberships { get; set; }
    public int TotalAchievements { get; set; }
    public int TotalParticipations { get; set; }
    public int TotalBookings { get; set; }
    public int OpenTickets { get; set; }
    public List<RecentActivityDto> RecentActivities { get; set; } = new();
}

public class RecentActivityDto
{
    public string Type { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string? Icon { get; set; }
}
