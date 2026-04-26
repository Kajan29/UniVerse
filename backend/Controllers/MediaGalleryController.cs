using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Media;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.Models;
using UniVerse.Api.Services.HeroBuilder;
using UniVerse.Api.Services.Media;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/media/gallery")]
public class MediaGalleryController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IMediaGalleryService _mediaGalleryService;
    private readonly INotificationService _notificationService;

    public MediaGalleryController(
        AppDbContext context,
        IMediaGalleryService mediaGalleryService,
        INotificationService notificationService)
    {
        _context = context;
        _mediaGalleryService = mediaGalleryService;
        _notificationService = notificationService;
    }

    [Authorize]
    [HttpGet("analytics")]
    public async Task<IActionResult> GetAnalytics([FromQuery] string period = "month", CancellationToken cancellationToken = default)
    {
        if (!await CanManageMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to view media analytics." });
        }

        var now = DateTime.UtcNow;
        var startDate = period switch
        {
            "week" => now.AddDays(-7),
            "year" => now.AddYears(-1),
            _ => now.AddMonths(-1) // month default
        };

        // Get all images
        var allImages = await _context.Set<MediaGalleryImage>()
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        // Calculate stats
        var totalImages = allImages.Count;
        var heroLayouts = await _context.HeroLayouts
            .AsNoTracking()
            .Include(l => l.CreatedByAdmin)
            .Include(l => l.CreatedByUser)
            .Where(l => !l.IsDeleted)
            .ToListAsync(cancellationToken);
        var posterCount = await _context.AiPosterDesigns.CountAsync(cancellationToken);
        var pendingHeroApprovals = heroLayouts.Count(l => l.ApprovalStatus == HeroApprovalStatuses.PendingApproval);
        var pendingApprovals = allImages.Count(i => !i.IsApproved) + pendingHeroApprovals;
        var monthlyUploads = allImages.Count(i => i.CreatedAtUtc >= now.AddMonths(-1));
        var totalStorageBytes = allImages.Sum(i => i.FileSizeBytes);
        var storageUsed = FormatFileSize(totalStorageBytes);

        // Get media club members
        var mediaMembers = await _context.ClubMemberships
            .AsNoTracking()
            .Where(m => m.ClubType == Clubs.MediaClub && m.IsActive)
            .Include(m => m.User)
            .ToListAsync(cancellationToken);

        var activeMembers = mediaMembers.Count;

        // Category breakdown
        var categoryBreakdown = allImages
            .GroupBy(i => i.Category)
            .Select(g => new CategoryBreakdownDto
            {
                Name = g.Key,
                Value = g.Count()
            })
            .OrderByDescending(c => c.Value)
            .Take(5)
            .ToList();

        // Upload trend calculation
        var imagesInPeriod = allImages.Where(i => i.CreatedAtUtc >= startDate).ToList();
        var uploadTrend = GetUploadTrend(imagesInPeriod, period, now);

        // Member statistics
        var memberStats = mediaMembers
            .Select(m =>
            {
                var userUploads = allImages.Count(i => i.UploadedByUserId == m.UserId);
                var lastUpload = allImages
                    .Where(i => i.UploadedByUserId == m.UserId)
                    .OrderByDescending(i => i.CreatedAtUtc)
                    .FirstOrDefault()?.CreatedAtUtc;

                return new MediaMemberDto
                {
                    Id = m.UserId,
                    Name = m.User != null ? $"{m.User.FirstName} {m.User.LastName}".Trim() : "Unknown",
                    Avatar = m.User?.ProfileImageUrl ?? "",
                    Role = MapPositionToRole(m.Position),
                    UploadCount = userUploads,
                    PostersCreated = 0, // AI Posters not yet tracked in DB
                    LastActive = FormatLastActive(lastUpload),
                    JoinedAt = m.JoinedAt.ToString("yyyy-MM-dd")
                };
            })
            .OrderByDescending(m => m.UploadCount)
            .ToList();

        var topContributors = memberStats.Take(3).ToList();

        // Recent activity from uploads
        var uploadActivity = allImages
            .OrderByDescending(i => i.CreatedAtUtc)
            .Take(10)
            .Select(i => new ActivityItemDto
            {
                Id = i.Id,
                Type = "upload",
                Message = $"uploaded \"{i.Title}\"",
                User = i.UploadedByName,
                Time = FormatTimeAgo(i.CreatedAtUtc),
                Avatar = ""
            })
            .ToList();

        var heroActivity = heroLayouts
            .OrderByDescending(l => l.UpdatedAtUtc)
            .Take(5)
            .Select(l => new ActivityItemDto
            {
                Id = -l.Id,
                Type = "hero",
                Message = l.IsPublished
                    ? $"published hero layout \"{l.Name}\""
                    : $"updated hero layout \"{l.Name}\"",
                User = l.CreatedByAdmin != null
                    ? $"{l.CreatedByAdmin.FirstName} {l.CreatedByAdmin.LastName}".Trim()
                    : l.CreatedByUser != null
                        ? $"{l.CreatedByUser.FirstName} {l.CreatedByUser.LastName}".Trim()
                        : "Media Club",
                Time = FormatTimeAgo(l.UpdatedAtUtc),
                Avatar = ""
            })
            .ToList();

        var recentActivity = uploadActivity
            .Concat(heroActivity)
            .OrderByDescending(a => a.Id < 0
                ? heroLayouts.FirstOrDefault(l => l.Id == -a.Id)?.UpdatedAtUtc ?? DateTime.MinValue
                : allImages.FirstOrDefault(i => i.Id == a.Id)?.CreatedAtUtc ?? DateTime.MinValue)
            .Take(10)
            .ToList();

        var response = new MediaAnalyticsResponseDto
        {
            Stats = new MediaStatsDto
            {
                TotalImages = totalImages,
                TotalPosters = posterCount,
                PendingApprovals = pendingApprovals,
                StorageUsed = storageUsed,
                MonthlyUploads = monthlyUploads,
                ActiveMembers = activeMembers
            },
            UploadTrend = uploadTrend,
            CategoryBreakdown = categoryBreakdown,
            TopContributors = topContributors,
            Members = memberStats,
            RecentActivity = recentActivity
        };

        return Ok(new { message = "Analytics data fetched successfully.", data = response });
    }

    private static List<UploadTrendDto> GetUploadTrend(List<MediaGalleryImage> images, string period, DateTime now)
    {
        return period switch
        {
            "week" => Enumerable.Range(0, 7)
                .Select(i => now.AddDays(-6 + i).Date)
                .Select(date => new UploadTrendDto
                {
                    Date = date.ToString("ddd"),
                    Uploads = images.Count(img => img.CreatedAtUtc.Date == date),
                    Posters = 0
                })
                .ToList(),
            "year" => Enumerable.Range(0, 12)
                .Select(i => new DateTime(now.Year, now.Month, 1).AddMonths(-11 + i))
                .Select(month => new UploadTrendDto
                {
                    Date = month.ToString("MMM"),
                    Uploads = images.Count(img => img.CreatedAtUtc.Year == month.Year && img.CreatedAtUtc.Month == month.Month),
                    Posters = 0
                })
                .ToList(),
            _ => Enumerable.Range(0, 4) // month - show 4 weeks
                .Select(i => now.AddDays(-(3 - i) * 7).Date)
                .Select((weekStart, idx) => new UploadTrendDto
                {
                    Date = $"Week {idx + 1}",
                    Uploads = images.Count(img => img.CreatedAtUtc >= weekStart && img.CreatedAtUtc < weekStart.AddDays(7)),
                    Posters = 0
                })
                .ToList()
        };
    }

    private static string MapPositionToRole(string position)
    {
        return position switch
        {
            ClubPositions.President or ClubPositions.VicePresident => "Coordinator",
            ClubPositions.Secretary or ClubPositions.Treasurer => "Designer",
            _ => "Member"
        };
    }

    private static string FormatFileSize(long bytes)
    {
        string[] sizes = { "B", "KB", "MB", "GB", "TB" };
        int order = 0;
        double size = bytes;
        while (size >= 1024 && order < sizes.Length - 1)
        {
            order++;
            size /= 1024;
        }
        return $"{size:0.##} {sizes[order]}";
    }

    private static string FormatLastActive(DateTime? lastActive)
    {
        if (!lastActive.HasValue) return "Never";
        return FormatTimeAgo(lastActive.Value);
    }

    private static string FormatTimeAgo(DateTime dateTime)
    {
        var diff = DateTime.UtcNow - dateTime;
        if (diff.TotalMinutes < 1) return "Just now";
        if (diff.TotalMinutes < 60) return $"{(int)diff.TotalMinutes} min ago";
        if (diff.TotalHours < 24) return $"{(int)diff.TotalHours} hours ago";
        if (diff.TotalDays < 7) return $"{(int)diff.TotalDays} days ago";
        if (diff.TotalDays < 30) return $"{(int)(diff.TotalDays / 7)} weeks ago";
        return dateTime.ToString("MMM dd, yyyy");
    }

    [Authorize]
    [HttpPost("seed-sample-data")]
    public async Task<IActionResult> SeedSampleData([FromQuery] bool force = false, CancellationToken cancellationToken = default)
    {
        // Only admins can seed data
        var actorType = GetActorType();
        if (!string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only admins can seed sample data." });
        }

        var existingCount = await _context.Set<MediaGalleryImage>().CountAsync(cancellationToken);

        if (existingCount > 0 && !force)
        {
            return Ok(new { message = $"Gallery already has {existingCount} images. Use force=true to add more sample data." });
        }

        var admin = await _context.Admins.FirstOrDefaultAsync(cancellationToken);
        var mediaMembers = await _context.ClubMemberships
            .Where(m => m.ClubType == Clubs.MediaClub && m.IsActive)
            .Include(m => m.User)
            .ToListAsync(cancellationToken);

        var random = new Random();
        var baseDate = DateTime.UtcNow;

        var sampleImages = new List<(string Title, string Category, string[] Tags, string ImageUrl)>
        {
            // Events
            ("Graduation Ceremony 2024", "Events", new[] { "graduation", "ceremony", "celebration" }, "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200"),
            ("Annual Tech Fest Opening", "Events", new[] { "tech", "fest", "innovation" }, "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200"),
            ("Cultural Night Performance", "Events", new[] { "culture", "performance", "dance" }, "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200"),
            ("Welcome Freshers Party", "Events", new[] { "freshers", "welcome", "party" }, "https://images.unsplash.com/photo-1529543544277-750e320ce553?w=1200"),
            ("Annual Day Celebration", "Events", new[] { "annual", "celebration", "awards" }, "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=1200"),
            ("Science Exhibition 2024", "Events", new[] { "science", "exhibition", "projects" }, "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1200"),
            ("Music Concert Night", "Events", new[] { "music", "concert", "band" }, "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200"),
            ("Entrepreneurship Summit", "Events", new[] { "startup", "business", "summit" }, "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200"),

            // Sports
            ("Inter-College Basketball Finals", "Sports", new[] { "basketball", "finals", "competition" }, "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200"),
            ("Football Championship Match", "Sports", new[] { "football", "championship", "team" }, "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200"),
            ("Swimming Competition", "Sports", new[] { "swimming", "pool", "competition" }, "https://images.unsplash.com/photo-1519315901367-f34ff9154487?w=1200"),
            ("Cricket Tournament Victory", "Sports", new[] { "cricket", "tournament", "victory" }, "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=1200"),
            ("Tennis Singles Final", "Sports", new[] { "tennis", "singles", "final" }, "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=1200"),
            ("Badminton Championship", "Sports", new[] { "badminton", "championship", "sports" }, "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200"),
            ("Volleyball Tournament", "Sports", new[] { "volleyball", "team", "tournament" }, "https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=1200"),

            // Academic
            ("Library Study Session", "Academic", new[] { "library", "study", "books" }, "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200"),
            ("Computer Lab Session", "Academic", new[] { "computer", "lab", "coding" }, "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200"),
            ("Chemistry Lab Experiment", "Academic", new[] { "chemistry", "lab", "experiment" }, "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1200"),
            ("Guest Lecture Series", "Academic", new[] { "lecture", "guest", "seminar" }, "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200"),
            ("Research Presentation", "Academic", new[] { "research", "presentation", "thesis" }, "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=1200"),
            ("Workshop on AI/ML", "Academic", new[] { "workshop", "AI", "machine learning" }, "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200"),

            // General Campus
            ("Campus Main Building", "General", new[] { "campus", "building", "architecture" }, "https://images.unsplash.com/photo-1562774053-701939374585?w=1200"),
            ("Student Lounge Area", "General", new[] { "lounge", "students", "hangout" }, "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200"),
            ("Campus Garden View", "General", new[] { "garden", "nature", "campus" }, "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200"),
            ("Cafeteria During Lunch", "General", new[] { "cafeteria", "food", "students" }, "https://images.unsplash.com/photo-1567521464027-f127ff144326?w=1200"),
            ("Sunset at Campus", "General", new[] { "sunset", "evening", "beautiful" }, "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=1200"),
            ("Campus Aerial View", "General", new[] { "aerial", "drone", "campus" }, "https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?w=1200"),

            // Media Club
            ("Photography Workshop", "Media Club", new[] { "photography", "workshop", "camera" }, "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200"),
            ("Video Production Team", "Media Club", new[] { "video", "production", "team" }, "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=1200"),
            ("Media Club Meeting", "Media Club", new[] { "meeting", "club", "planning" }, "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200"),
            ("Drone Photography Session", "Media Club", new[] { "drone", "photography", "aerial" }, "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=1200"),
            ("Photo Editing Workshop", "Media Club", new[] { "editing", "photoshop", "workshop" }, "https://images.unsplash.com/photo-1572044162444-ad60f128bdea?w=1200"),
            ("Behind the Scenes", "Media Club", new[] { "BTS", "filming", "production" }, "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200"),
        };

        var galleryImages = new List<MediaGalleryImage>();

        for (int i = 0; i < sampleImages.Count; i++)
        {
            var (title, category, tags, imageUrl) = sampleImages[i];

            int? uploadedByUserId = null;
            int? uploadedByAdminId = null;
            string uploadedByName;

            if (mediaMembers.Count > 0 && random.NextDouble() > 0.3)
            {
                var member = mediaMembers[random.Next(mediaMembers.Count)];
                uploadedByUserId = member.UserId;
                uploadedByName = member.User != null
                    ? $"{member.User.FirstName} {member.User.LastName}".Trim()
                    : "Media Club Member";
            }
            else if (admin != null)
            {
                uploadedByAdminId = admin.Id;
                uploadedByName = $"{admin.FirstName} {admin.LastName}".Trim();
            }
            else
            {
                uploadedByName = "System";
            }

            var daysAgo = random.Next(0, 90);
            var hoursAgo = random.Next(0, 24);
            var createdAt = baseDate.AddDays(-daysAgo).AddHours(-hoursAgo);

            galleryImages.Add(new MediaGalleryImage
            {
                Title = title,
                ImageUrl = imageUrl,
                CloudinaryPublicId = $"seed_{i}_{Guid.NewGuid():N}",
                Category = category,
                TagsJson = System.Text.Json.JsonSerializer.Serialize(tags),
                IsApproved = random.NextDouble() > 0.1,
                FileSizeBytes = random.Next(500000, 5000000),
                Width = 1200,
                Height = random.Next(700, 900),
                Format = "jpg",
                UploadedByUserId = uploadedByUserId,
                UploadedByAdminId = uploadedByAdminId,
                UploadedByName = uploadedByName,
                CreatedAtUtc = createdAt,
                UpdatedAtUtc = createdAt
            });
        }

        await _context.Set<MediaGalleryImage>().AddRangeAsync(galleryImages, cancellationToken);
        var seededHeroLayouts = await SampleHeroLayoutSeeder.SeedAsync(_context, admin, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new {
            message = $"Successfully added {galleryImages.Count} sample images and {seededHeroLayouts} sample hero layouts.",
            totalImages = existingCount + galleryImages.Count
        });
    }

    [HttpGet]
    public async Task<IActionResult> GetGalleryImages([FromQuery] bool includeAll = false, [FromQuery] string? category = null, [FromQuery] string? search = null, CancellationToken cancellationToken = default)
    {
        var includeUnapproved = false;

        if (includeAll)
        {
            if (!User.Identity?.IsAuthenticated ?? true)
            {
                return Unauthorized(new { message = "Authentication is required to fetch full gallery data." });
            }

            var canReview = await CanReviewMediaGalleryAsync(cancellationToken);
            if (!canReview)
            {
                return Forbid();
            }

            includeUnapproved = true;
        }

        var images = await _mediaGalleryService.GetGalleryImagesAsync(includeUnapproved, category, search, cancellationToken);
        return Ok(new { message = "Gallery images fetched successfully.", data = images });
    }

    [Authorize]
    [HttpGet("my-submissions")]
    public async Task<IActionResult> GetMySubmissions(CancellationToken cancellationToken = default)
    {
        var actorType = GetActorType();
        var actorId = GetActorId();

        if (!string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase) || actorId <= 0)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only users can access this endpoint." });
        }

        if (!await IsMediaClubMemberAsync(actorId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You must be a Media Club member to access submissions." });
        }

        var images = await _mediaGalleryService.GetGalleryImagesByUserAsync(actorId, cancellationToken);
        return Ok(new { message = "Your media submissions fetched successfully.", data = images });
    }

    [Authorize]
    [HttpPost]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> UploadGalleryImage([FromForm] UploadGalleryImageDto dto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
            return BadRequest(new { message = "Validation failed.", errors });
        }

        if (!await CanManageMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to upload gallery images." });
        }

        try
        {
            var actorId = GetActorId();
            var actorType = GetActorType();
            if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
            {
                return Unauthorized(new { message = "Invalid token claims." });
            }

            var canReview = await CanReviewMediaGalleryAsync(cancellationToken);
            var image = await _mediaGalleryService.UploadGalleryImageAsync(dto, actorId, actorType, canReview, cancellationToken);

            if (!canReview)
            {
                await _notificationService.NotifyAdminsAsync(new NotificationMessageDto
                {
                    Type = "media-image-review-request",
                    Title = "New Media Image Request",
                    Message = $"{image.UploaderName} submitted \"{image.Title}\" for gallery review.",
                    Data = new { imageId = image.Id }
                }, cancellationToken);

                return Ok(new { message = "Image submitted for review. A media admin will review it soon.", data = image });
            }

            return Ok(new { message = "Image uploaded successfully.", data = image });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize]
    [HttpPut("{id:int}")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> UpdateGalleryImage([FromRoute] int id, [FromForm] UpdateGalleryImageDto dto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
            return BadRequest(new { message = "Validation failed.", errors });
        }

        if (!await CanReviewMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to update gallery images." });
        }

        try
        {
            var image = await _mediaGalleryService.UpdateGalleryImageAsync(id, dto, cancellationToken);
            if (image == null)
            {
                return NotFound(new { message = "Gallery image not found." });
            }

            return Ok(new { message = "Image updated successfully.", data = image });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize]
    [HttpPatch("{id:int}/approval")]
    public async Task<IActionResult> UpdateGalleryImageApproval([FromRoute] int id, [FromBody] UpdateGalleryImageApprovalDto dto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
            return BadRequest(new { message = "Validation failed.", errors });
        }

        if (!await CanReviewMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to update gallery visibility." });
        }

        var existingImage = await _context.Set<MediaGalleryImage>()
            .AsNoTracking()
            .FirstOrDefaultAsync(i => i.Id == id, cancellationToken);

        if (existingImage == null)
        {
            return NotFound(new { message = "Gallery image not found." });
        }

        var image = await _mediaGalleryService.UpdateGalleryImageApprovalAsync(id, dto.IsApproved, cancellationToken);
        if (image == null)
        {
            return NotFound(new { message = "Gallery image not found." });
        }

        if (dto.IsApproved && existingImage.UploadedByUserId.HasValue)
        {
            await _notificationService.NotifyUserAsync(existingImage.UploadedByUserId.Value, new NotificationMessageDto
            {
                Type = "media-image-approved",
                Title = "Image Approved",
                Message = $"Your image \"{existingImage.Title}\" was approved and is now visible in the gallery.",
                Data = new { imageId = existingImage.Id }
            }, cancellationToken);
        }

        return Ok(new
        {
            message = dto.IsApproved ? "Image is now visible in the public gallery." : "Image has been restricted from the public gallery.",
            data = image
        });
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteGalleryImage([FromRoute] int id, CancellationToken cancellationToken = default)
    {
        if (!await CanReviewMediaGalleryAsync(cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to delete gallery images." });
        }

        try
        {
            var existingImage = await _context.Set<MediaGalleryImage>()
                .AsNoTracking()
                .FirstOrDefaultAsync(i => i.Id == id, cancellationToken);

            var deleted = await _mediaGalleryService.DeleteGalleryImageAsync(id, cancellationToken);
            if (!deleted)
            {
                return NotFound(new { message = "Gallery image not found." });
            }

            if (existingImage is not null && !existingImage.IsApproved && existingImage.UploadedByUserId.HasValue)
            {
                await _notificationService.NotifyUserAsync(existingImage.UploadedByUserId.Value, new NotificationMessageDto
                {
                    Type = "media-image-rejected",
                    Title = "Image Rejected",
                    Message = $"Your image \"{existingImage.Title}\" was rejected by a media admin.",
                    Data = new { imageId = existingImage.Id }
                }, cancellationToken);
            }

            return Ok(new { message = "Image deleted successfully." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    private int GetActorId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue(ClaimTypes.Name) ?? User.FindFirstValue("sub");
        return int.TryParse(sub, out var id) ? id : 0;
    }

    private string GetActorType()
    {
        return User.FindFirstValue("userType") ?? string.Empty;
    }

    private async Task<bool> CanManageMediaGalleryAsync(CancellationToken cancellationToken)
    {
        var actorType = GetActorType();
        var actorId = GetActorId();

        if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
        {
            return false;
        }

        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        if (!string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return await IsMediaClubMemberAsync(actorId, cancellationToken);
    }

    private async Task<bool> CanReviewMediaGalleryAsync(CancellationToken cancellationToken)
    {
        var actorType = GetActorType();
        var actorId = GetActorId();

        if (actorId <= 0 || string.IsNullOrWhiteSpace(actorType))
        {
            return false;
        }

        if (string.Equals(actorType, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        if (!string.Equals(actorType, "User", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return await _context.ClubMemberships.AsNoTracking().AnyAsync(m =>
            m.UserId == actorId
            && m.ClubType == Clubs.MediaClub
            && m.IsActive
            && (m.Position == ClubPositions.President
                || m.Position == ClubPositions.VicePresident
                || m.Position == ClubPositions.Secretary
                || m.Position == ClubPositions.Treasurer),
            cancellationToken);
    }

    private Task<bool> IsMediaClubMemberAsync(int actorId, CancellationToken cancellationToken)
    {
        return _context.ClubMemberships.AsNoTracking().AnyAsync(m =>
            m.UserId == actorId
            && m.ClubType == Clubs.MediaClub
            && m.IsActive,
            cancellationToken);
    }
}
