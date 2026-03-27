using Microsoft.EntityFrameworkCore;
using System.Globalization;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Profile;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Services.Media;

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

public class ProfileService : IProfileService
{
    private readonly AppDbContext _context;
    private readonly ICloudinaryMediaService _cloudinaryService;
    private readonly ILogger<ProfileService> _logger;

    public ProfileService(
        AppDbContext context,
        ICloudinaryMediaService cloudinaryService,
        ILogger<ProfileService> logger)
    {
        _context = context;
        _cloudinaryService = cloudinaryService;
        _logger = logger;
    }

    public async Task<UserProfileDto?> GetUserProfileAsync(int userId)
    {
        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .ThenInclude(cm => cm.Club)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null) return null;

        var normalizedImageUrl = NormalizeProfileImageUrl(user.ProfileImageUrl);
        if (!string.Equals(user.ProfileImageUrl, normalizedImageUrl, StringComparison.Ordinal))
        {
            user.ProfileImageUrl = normalizedImageUrl;
            user.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        return MapToUserProfileDto(user);
    }

    public async Task<UserProfileDto?> UpdateUserProfileAsync(int userId, UpdateProfileDto dto)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return null;

        if (dto.FirstName != null) user.FirstName = dto.FirstName;
        if (dto.LastName != null) user.LastName = dto.LastName;
        if (dto.PhoneNumber != null) user.PhoneNumber = dto.PhoneNumber;
        if (dto.Address != null) user.Address = dto.Address;
        if (dto.DateOfBirth != null) user.DateOfBirth = dto.DateOfBirth;
        if (dto.Gender != null) user.Gender = dto.Gender;
        if (dto.Department != null) user.Department = dto.Department;
        if (dto.Bio != null) user.Bio = dto.Bio;

        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return await GetUserProfileAsync(userId);
    }

    public async Task<string?> UploadProfileImageAsync(int userId, IFormFile file)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return null;

        // Delete old image if exists
        if (!string.IsNullOrEmpty(user.ProfileImagePublicId))
        {
            try
            {
                await _cloudinaryService.DeleteImageAsync(user.ProfileImagePublicId);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to delete old profile image for user {UserId}", userId);
            }
        }

        // Upload new image
        var result = await _cloudinaryService.UploadProfileImageAsync(file, userId);

        user.ProfileImageUrl = NormalizeProfileImageUrl(result.SecureUrl);
        user.ProfileImagePublicId = result.PublicId;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return result.SecureUrl;
    }

    public async Task<bool> DeleteProfileImageAsync(int userId)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return false;

        if (!string.IsNullOrEmpty(user.ProfileImagePublicId))
        {
            await _cloudinaryService.DeleteImageAsync(user.ProfileImagePublicId);
        }

        user.ProfileImageUrl = null;
        user.ProfileImagePublicId = null;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<ProfileDashboardSummaryDto> GetDashboardSummaryAsync(int userId)
    {
        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
        {
            return new ProfileDashboardSummaryDto();
        }

        var totalClubMemberships = user.ClubMemberships.Count;

        var totalBookings = await _context.Set<StudySeatBooking>()
            .Where(b => b.BookedByUserId == userId)
            .CountAsync();

        var openTickets = await _context.SupportTickets
            .Where(t => t.UserId == userId && (t.Status == SupportTicketStatuses.Open || t.Status == SupportTicketStatuses.InProgress))
            .CountAsync();

        var recentActivities = new List<RecentActivityDto>();

        // Get recent bookings
        var recentBookings = await _context.Set<StudySeatBooking>()
            .Where(b => b.BookedByUserId == userId)
            .OrderByDescending(b => b.CreatedAtUtc)
            .Take(3)
            .Select(b => new RecentActivityDto
            {
                Type = "booking",
                Description = $"Booked seat {b.ChairLabel} in study area",
                Timestamp = b.CreatedAtUtc,
                Icon = "calendar"
            })
            .ToListAsync();

        recentActivities.AddRange(recentBookings);

        // Get recent tickets
        var recentTickets = await _context.SupportTickets
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAtUtc)
            .Take(2)
            .Select(t => new RecentActivityDto
            {
                Type = "ticket",
                Description = $"Support ticket: {t.Subject}",
                Timestamp = t.CreatedAtUtc,
                Icon = "ticket"
            })
            .ToListAsync();

        recentActivities.AddRange(recentTickets);

        return new ProfileDashboardSummaryDto
        {
            TotalClubMemberships = totalClubMemberships,
            TotalAchievements = 0,
            TotalParticipations = 0,
            TotalBookings = totalBookings,
            OpenTickets = openTickets,
            RecentActivities = recentActivities.OrderByDescending(a => a.Timestamp).Take(5).ToList()
        };
    }

    public async Task<List<BookingHistoryDto>> GetBookingHistoryAsync(int userId, string? bookingType = null)
    {
        var bookings = new List<BookingHistoryDto>();

        // Get study area bookings
        if (string.IsNullOrEmpty(bookingType) || bookingType == "study")
        {
            try
            {
                var studyBookings = await _context.Set<StudySeatBooking>()
                    .Include(b => b.StudyRoomLayout)
                    .Where(b => b.BookedByUserId == userId)
                    .OrderByDescending(b => b.StartTimeUtc)
                    .Select(b => new BookingHistoryDto
                    {
                        Id = b.Id,
                        BookingType = "Study Area",
                        FacilityName = b.StudyRoomLayout != null ? b.StudyRoomLayout.Name : "Study Room",
                        BookingDate = b.StartTimeUtc.Date,
                        StartTime = b.StartTimeUtc.TimeOfDay,
                        EndTime = b.EndTimeUtc.TimeOfDay,
                        Status = b.Status,
                        SeatNumber = b.ChairLabel,
                        Notes = null
                    })
                    .ToListAsync();

                bookings.AddRange(studyBookings);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to load study bookings for user {UserId}", userId);
            }
        }

        // Get sports bookings from SportsBooking table
        if (string.IsNullOrEmpty(bookingType) || bookingType == "sports")
        {
            try
            {
                var sportsBookings = await _context.Set<Models.SportsBooking.Booking>()
                    .Include(b => b.Facility)
                    .Where(b => b.StudentId == userId)
                    .OrderByDescending(b => b.BookingDate)
                    .Select(b => new BookingHistoryDto
                    {
                        Id = b.Id,
                        BookingType = "Sports Facility",
                        FacilityName = b.Facility != null ? b.Facility.Name : "Sports Facility",
                        BookingDate = b.BookingDate,
                        StartTime = b.StartTime,
                        EndTime = b.EndTime,
                        Status = string.IsNullOrWhiteSpace(b.Status) ? "Pending" : b.Status,
                        SeatNumber = null,
                        Notes = b.Purpose
                    })
                    .ToListAsync();

                bookings.AddRange(sportsBookings);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to load legacy sports bookings for user {UserId}", userId);
            }

            try
            {
                // Also include Sports City bookings because they are stored in a separate table.
                var sportsCityBookings = await _context.Set<UniVerse.Api.Models.SportsCity.SportsBooking>()
                    .Include(b => b.Facility)
                    .Where(b => b.StudentId == userId)
                    .OrderByDescending(b => b.BookingDate)
                    .Select(b => new
                    {
                        b.Id,
                        b.BookingDate,
                        b.StartTime,
                        b.EndTime,
                        b.Status,
                        FacilityName = b.Facility != null ? b.Facility.Name : "Sports Facility",
                        SportType = b.Facility != null ? b.Facility.SportType : null,
                        b.RejectionReason
                    })
                    .ToListAsync();

                foreach (var b in sportsCityBookings)
                {
                    TimeSpan.TryParse(b.StartTime, out var parsedStartTime);
                    TimeSpan.TryParse(b.EndTime, out var parsedEndTime);

                    bookings.Add(new BookingHistoryDto
                    {
                        Id = b.Id,
                        BookingType = string.IsNullOrWhiteSpace(b.SportType) ? "Sports Facility" : $"Sports Facility ({b.SportType})",
                        FacilityName = b.FacilityName,
                        BookingDate = b.BookingDate,
                        StartTime = parsedStartTime,
                        EndTime = parsedEndTime,
                        Status = string.IsNullOrWhiteSpace(b.Status) ? "Pending" : b.Status,
                        SeatNumber = null,
                        Notes = b.RejectionReason
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to load Sports City bookings for user {UserId}", userId);
            }
        }

        return bookings.OrderByDescending(b => b.BookingDate).ToList();
    }

    public async Task<List<UserAchievementDto>> GetAchievementsAsync(int userId)
    {
        var achievements = new List<UserAchievementDto>();

        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .ThenInclude(cm => cm.Club)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null) return achievements;

        // Add achievements based on club leadership positions
        foreach (var membership in user.ClubMemberships.Where(m => m.IsHighPosition))
        {
            achievements.Add(new UserAchievementDto
            {
                Id = membership.Id,
                Title = $"{ClubPositions.GetDisplayName(membership.Position)} - {membership.Club?.Name}",
                Description = $"Leadership position in {membership.Club?.Name}",
                Type = "leadership",
                ClubName = membership.Club?.Name,
                AchievedAt = membership.JoinedAt,
                BadgeIcon = "award"
            });
        }

        return achievements;
    }

    public Task<List<UserParticipationDto>> GetParticipationsAsync(int userId)
    {
        var participations = new List<UserParticipationDto>();

        // Get event participations if EventActivity model exists
        // This would need to be extended based on actual event participation tracking

        return Task.FromResult(participations);
    }

    private UserProfileDto MapToUserProfileDto(User user)
    {
        return new UserProfileDto
        {
            Id = user.Id,
            Email = user.Email,
            Username = user.Username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            PhoneNumber = user.PhoneNumber,
            Address = user.Address,
            DateOfBirth = user.DateOfBirth,
            Gender = user.Gender,
            Department = user.Department,
            StudentId = user.StudentId,
            Bio = user.Bio,
            ProfileImageUrl = user.ProfileImageUrl,
            Role = user.Role,
            UserType = "User",
            CreatedAt = user.CreatedAt,
            LastLoginAt = user.LastLoginAt,
            ClubMemberships = user.ClubMemberships.Select(cm => new ClubMembershipDetailDto
            {
                ClubId = cm.ClubId ?? 0,
                ClubName = cm.Club?.Name ?? "",
                ClubType = cm.ClubType,
                Position = cm.Position,
                PositionDisplayName = ClubPositions.GetDisplayName(cm.Position),
                IsLeadership = cm.IsHighPosition,
                JoinedAt = cm.JoinedAt
            }).ToList()
        };
    }

    private static string? NormalizeProfileImageUrl(string? rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            return null;
        }

        var trimmed = rawUrl.Trim();

        if (trimmed.StartsWith("uploads/", true, CultureInfo.InvariantCulture))
        {
            return $"/{trimmed}";
        }

        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var absoluteUri))
        {
            if (absoluteUri.AbsolutePath.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase))
            {
                return absoluteUri.AbsolutePath;
            }

            return trimmed;
        }

        return trimmed;
    }
}
