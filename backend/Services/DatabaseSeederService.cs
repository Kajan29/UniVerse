using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Email;
using AdminModel = UniVerse.Api.Models.Authentication.Admin;

namespace UniVerse.Api.Services;

public class DatabaseSeederService : IDatabaseSeederService
{
    private readonly AppDbContext _context;
    private readonly AdminRepository _adminRepo;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _config;
    private readonly ILogger<DatabaseSeederService> _logger;

    public DatabaseSeederService(
        AppDbContext context,
        AdminRepository adminRepo,
        IEmailService emailService,
        IConfiguration config,
        ILogger<DatabaseSeederService> logger)
    {
        _context = context;
        _adminRepo = adminRepo;
        _emailService = emailService;
        _config = config;
        _logger = logger;
    }

    public async Task SeedAsync()
    {
        _logger.LogInformation("========================================");
        _logger.LogInformation("  UniVerse Database Seeder Starting...");
        _logger.LogInformation("========================================");

        // Ensure database is created & migrated
        try
        {
            var pendingMigrations = await _context.Database.GetPendingMigrationsAsync();
            var pending = pendingMigrations.ToList();
            if (pending.Any())
            {
                _logger.LogInformation("Applying {Count} pending migrations...", pending.Count);
                await _context.Database.MigrateAsync();
                _logger.LogInformation("Migrations applied successfully.");
            }
            else
            {
                await _context.Database.EnsureCreatedAsync();
                _logger.LogInformation("Database is up to date.");
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Migration failed, falling back to EnsureCreated...");
            await _context.Database.EnsureCreatedAsync();
        }

        try
        {
            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS StudySeatBookings (
                    Id INT NOT NULL AUTO_INCREMENT,
                    StudyRoomLayoutId INT NOT NULL,
                    BookedByUserId INT NOT NULL,
                    ChairId VARCHAR(80) NOT NULL,
                    ChairLabel VARCHAR(120) NOT NULL,
                    StartTimeUtc DATETIME(6) NOT NULL,
                    EndTimeUtc DATETIME(6) NOT NULL,
                    Status VARCHAR(20) NOT NULL,
                    CreatedAtUtc DATETIME(6) NOT NULL,
                    PRIMARY KEY (Id),
                    INDEX IX_StudySeatBookings_RoomChairTime (StudyRoomLayoutId, ChairId, StartTimeUtc, EndTimeUtc),
                    INDEX IX_StudySeatBookings_UserTime (BookedByUserId, StartTimeUtc),
                    CONSTRAINT FK_StudySeatBookings_StudyRoomLayouts_StudyRoomLayoutId
                        FOREIGN KEY (StudyRoomLayoutId) REFERENCES StudyRoomLayouts (Id)
                        ON DELETE CASCADE,
                    CONSTRAINT FK_StudySeatBookings_Users_BookedByUserId
                        FOREIGN KEY (BookedByUserId) REFERENCES Users (Id)
                        ON DELETE CASCADE
                );
            ");
            _logger.LogInformation("StudySeatBookings table check completed.");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to ensure StudySeatBookings table exists.");
        }

        try
        {
            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `facilities` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `Name` varchar(100) NOT NULL,
                    `SportType` varchar(50) NOT NULL,
                    `Location` varchar(200) NOT NULL,
                    `Description` varchar(1000) NULL,
                    `Rules` varchar(2000) NULL,
                    `ImageUrl` longtext NULL,
                    `PricePerHour` decimal(10,2) NOT NULL,
                    `Capacity` int NOT NULL,
                    `IsActive` tinyint(1) NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    `UpdatedAt` datetime(6) NOT NULL,
                    `MaintenanceStartTime` datetime(6) NULL,
                    `MaintenanceEndTime` datetime(6) NULL,
                    `MaxBookingDuration` int NOT NULL,
                    `AdvanceBookingDaysLimit` int NOT NULL,
                    `Amenities` longtext NULL,
                    `CancellationDeadlineHours` int NOT NULL,
                    `ContactInfo` longtext NULL,
                    `MinBookingDuration` int NOT NULL,
                    `MaxConsecutiveBookingsPerDay` int NOT NULL,
                    `RequiresApproval` tinyint(1) NOT NULL,
                    `OpeningTime` time(6) NOT NULL,
                    `ClosingTime` time(6) NOT NULL,
                    PRIMARY KEY (`Id`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `bookings` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `StudentId` int NOT NULL,
                    `FacilityId` int NOT NULL,
                    `BookingDate` datetime(6) NOT NULL,
                    `StartTime` varchar(5) NOT NULL,
                    `EndTime` varchar(5) NOT NULL,
                    `NumberOfPlayers` int NOT NULL,
                    `Purpose` varchar(500) NULL,
                    `Status` varchar(20) NOT NULL,
                    `TotalAmount` decimal(10,2) NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    `UpdatedAt` datetime(6) NOT NULL,
                    `ApprovedAt` datetime(6) NULL,
                    `ApprovedByAdminId` int NULL,
                    `CancelledAt` datetime(6) NULL,
                    `CancellationReason` varchar(500) NULL,
                    PRIMARY KEY (`Id`),
                    INDEX `IX_bookings_StudentId_BookingDate` (`StudentId`, `BookingDate`),
                    INDEX `IX_bookings_FacilityId_BookingDate_Status` (`FacilityId`, `BookingDate`, `Status`),
                    CONSTRAINT `FK_bookings_users_StudentId` FOREIGN KEY (`StudentId`) REFERENCES `users` (`Id`) ON DELETE RESTRICT,
                    CONSTRAINT `FK_bookings_facilities_FacilityId` FOREIGN KEY (`FacilityId`) REFERENCES `facilities` (`Id`) ON DELETE RESTRICT,
                    CONSTRAINT `FK_bookings_admins_ApprovedByAdminId` FOREIGN KEY (`ApprovedByAdminId`) REFERENCES `admins` (`Id`) ON DELETE SET NULL
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `sportsbookings` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `StudentId` int NOT NULL,
                    `FacilityId` int NOT NULL,
                    `BookingDate` datetime(6) NOT NULL,
                    `StartTime` varchar(5) NOT NULL,
                    `EndTime` varchar(5) NOT NULL,
                    `Status` varchar(20) NOT NULL,
                    `PointsUsed` int NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    `UpdatedAt` datetime(6) NOT NULL,
                    `ApprovedAt` datetime(6) NULL,
                    `ApprovedBy` int NULL,
                    `RejectedAt` datetime(6) NULL,
                    `RejectedBy` int NULL,
                    `RejectionReason` varchar(500) NULL,
                    PRIMARY KEY (`Id`),
                    INDEX `IX_sportsbookings_StudentId_BookingDate` (`StudentId`, `BookingDate`),
                    INDEX `IX_sportsbookings_FacilityId_BookingDate_StartTime` (`FacilityId`, `BookingDate`, `StartTime`),
                    CONSTRAINT `FK_sportsbookings_users_StudentId` FOREIGN KEY (`StudentId`) REFERENCES `users` (`Id`) ON DELETE RESTRICT,
                    CONSTRAINT `FK_sportsbookings_facilities_FacilityId` FOREIGN KEY (`FacilityId`) REFERENCES `facilities` (`Id`) ON DELETE RESTRICT,
                    CONSTRAINT `FK_sportsbookings_admins_ApprovedBy` FOREIGN KEY (`ApprovedBy`) REFERENCES `admins` (`Id`) ON DELETE SET NULL,
                    CONSTRAINT `FK_sportsbookings_admins_RejectedBy` FOREIGN KEY (`RejectedBy`) REFERENCES `admins` (`Id`) ON DELETE SET NULL
                );
            ");
            _logger.LogInformation("Sports booking table checks completed.");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to ensure sports booking tables exist.");
        }

        try
        {
            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `roles` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `RoleName` varchar(100) NOT NULL,
                    PRIMARY KEY (`Id`),
                    UNIQUE KEY `IX_roles_RoleName` (`RoleName`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `tasks` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `Title` varchar(200) NOT NULL,
                    `Description` varchar(2000) NULL,
                    `AssignedTo` int NOT NULL,
                    `Deadline` datetime(6) NOT NULL,
                    `Status` varchar(50) NOT NULL,
                    `CreatedBy` int NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    PRIMARY KEY (`Id`),
                    INDEX `IX_tasks_AssignedTo_Status` (`AssignedTo`, `Status`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `attendance` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `UserId` int NOT NULL,
                    `Date` datetime(6) NOT NULL,
                    `Status` varchar(20) NOT NULL,
                    `RecordedBy` int NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    PRIMARY KEY (`Id`),
                    UNIQUE KEY `IX_attendance_UserId_Date` (`UserId`, `Date`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `pointslog` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `UserId` int NOT NULL,
                    `Points` int NOT NULL,
                    `Reason` varchar(500) NOT NULL,
                    `CreatedBy` int NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    PRIMARY KEY (`Id`),
                    INDEX `IX_pointslog_UserId_CreatedAt` (`UserId`, `CreatedAt`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `events` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `Name` varchar(200) NOT NULL,
                    `Date` datetime(6) NOT NULL,
                    `Location` varchar(250) NOT NULL,
                    PRIMARY KEY (`Id`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `eventparticipants` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `EventId` int NOT NULL,
                    `UserId` int NOT NULL,
                    PRIMARY KEY (`Id`),
                    UNIQUE KEY `IX_eventparticipants_EventId_UserId` (`EventId`, `UserId`)
                );
            ");

            await _context.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `teammembers` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `TeamId` int NOT NULL,
                    `UserId` int NOT NULL,
                    PRIMARY KEY (`Id`),
                    UNIQUE KEY `IX_teammembers_TeamId_UserId` (`TeamId`, `UserId`)
                );
            ");

            _logger.LogInformation("Sports council table checks completed.");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to ensure sports council tables exist.");
        }

        // Seed clubs first
        try
        {
            await SeedClubsAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] Club seeding failed");
        }

        // Seed admin account
        try
        {
            await SeedAdminAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] Admin seeding failed - admin may already exist");
        }

        // Seed media gallery sample data
        try
        {
            await SeedMediaGalleryAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] Media gallery seeding failed");
        }

        // Seed event management sample data
        try
        {
            await SeedEventFunctionsAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] Event function seeding failed");
        }

        _logger.LogInformation("========================================");
        _logger.LogInformation("  Database Seeding Complete!");
        _logger.LogInformation("========================================");
    }
    
    private async Task SeedClubsAsync()
    {
        // Check if clubs already exist
        if (await _context.Clubs.AnyAsync())
        {
            _logger.LogInformation("[Seeder] Clubs already exist, skipping...");
            return;
        }
        
        var clubs = new[]
        {
            new Club { ClubType = Clubs.MediaClub, Name = "Media Club", Description = "Photography, videography, and media production", IsActive = true, CreatedAt = DateTime.UtcNow.AddYears(-2) },
            new Club { ClubType = Clubs.SportsClub, Name = "Sports Club", Description = "Athletics, team sports, and fitness activities", IsActive = true, CreatedAt = DateTime.UtcNow.AddYears(-2) },
            new Club { ClubType = Clubs.EventManagement, Name = "Event Management", Description = "Planning and organizing campus events", IsActive = true, CreatedAt = DateTime.UtcNow.AddYears(-2) }
        };
        
        await _context.Clubs.AddRangeAsync(clubs);
        await _context.SaveChangesAsync();
        _logger.LogInformation("[Seeder] ✅ Created {Count} clubs", clubs.Length);
    }
    
    private async Task SeedAdminAsync()
    {
        // Get admin email from config or use default test admin
        const string testAdminEmail = "admin@universe.edu";
        const string testAdminPassword = "Admin@123";
        
        var adminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL")
                        ?? _config["Admin:Email"]
                        ?? testAdminEmail;
        
        // Check if admin with this email already exists
        var existingAdmin = await _context.Admins.FirstOrDefaultAsync(a => a.Email == adminEmail);
        if (existingAdmin != null)
        {
            _logger.LogInformation("[Seeder] Admin already exists: {Email}", adminEmail);
            return;
        }
        
        var isTestAdmin = adminEmail == testAdminEmail;
        var rawPassword = isTestAdmin ? testAdminPassword : GenerateSecurePassword();
        var admin = new AdminModel
        {
            Email = adminEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(rawPassword),
            FirstName = "System",
            LastName = "Admin",
            Department = "Administration",
            Role = "superadmin",
            IsActive = true,
            IsFirstLogin = !isTestAdmin,
            MustChangePassword = !isTestAdmin,
            EmailVerified = true,
            ApprovalStatus = "approved",
            CreatedAt = DateTime.UtcNow
        };

        await _adminRepo.CreateAsync(admin);
        _logger.LogInformation("[Seeder] ✅ Super Admin created: {Email}", adminEmail);
        _logger.LogInformation("[Seeder] 🔑 Admin Login: {Email} / {Password}", adminEmail, rawPassword);

        // Send credentials via email (skip for test admin)
        if (!isTestAdmin)
        {
            try
            {
                await _emailService.SendAdminCredentialsAsync(adminEmail, "System Admin", rawPassword, true);
                _logger.LogInformation("[Seeder] ✅ Admin credentials sent to {Email}", adminEmail);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[Seeder] ⚠ Failed to email admin credentials. Logging password as fallback.");
            }
        }
    }

    private static string GenerateSecurePassword()
    {
        const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const string lower = "abcdefghjkmnpqrstuvwxyz";
        const string digits = "23456789";
        const string special = "!@#$%";

        var rng = new Random();
        var pw = new char[12];
        pw[0] = upper[rng.Next(upper.Length)];
        pw[1] = lower[rng.Next(lower.Length)];
        pw[2] = digits[rng.Next(digits.Length)];
        pw[3] = special[rng.Next(special.Length)];

        var all = upper + lower + digits + special;
        for (int i = 4; i < pw.Length; i++)
            pw[i] = all[rng.Next(all.Length)];

        return new string(pw.OrderBy(_ => rng.Next()).ToArray());
    }

    private async Task SeedMediaGalleryAsync()
    {
        // Check if media gallery images already exist
        if (await _context.Set<MediaGalleryImage>().AnyAsync())
        {
            _logger.LogInformation("[Seeder] Media gallery images already exist, skipping...");
            return;
        }

        // Get admin to use as uploader (fallback)
        var admin = await _context.Admins.FirstOrDefaultAsync();

        // Get media club members if any exist
        var mediaMembers = await _context.ClubMemberships
            .Where(m => m.ClubType == Clubs.MediaClub && m.IsActive)
            .Include(m => m.User)
            .ToListAsync();

        var random = new Random();
        var baseDate = DateTime.UtcNow;

        // Sample university-related images using Unsplash (free to use)
        var sampleImages = new List<(string Title, string Category, string[] Tags, string ImageUrl)>
        {
            // Events Category
            ("Graduation Ceremony 2024", "Events", new[] { "graduation", "ceremony", "celebration" }, "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200"),
            ("Annual Tech Fest Opening", "Events", new[] { "tech", "fest", "innovation" }, "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200"),
            ("Cultural Night Performance", "Events", new[] { "culture", "performance", "dance" }, "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200"),
            ("Welcome Freshers Party", "Events", new[] { "freshers", "welcome", "party" }, "https://images.unsplash.com/photo-1529543544277-750e320ce553?w=1200"),
            ("Annual Day Celebration", "Events", new[] { "annual", "celebration", "awards" }, "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=1200"),
            ("Science Exhibition 2024", "Events", new[] { "science", "exhibition", "projects" }, "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1200"),
            ("Music Concert Night", "Events", new[] { "music", "concert", "band" }, "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200"),
            ("Entrepreneurship Summit", "Events", new[] { "startup", "business", "summit" }, "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200"),

            // Sports Category
            ("Inter-College Basketball Finals", "Sports", new[] { "basketball", "finals", "competition" }, "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200"),
            ("Football Championship Match", "Sports", new[] { "football", "championship", "team" }, "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200"),
            ("Swimming Competition", "Sports", new[] { "swimming", "pool", "competition" }, "https://images.unsplash.com/photo-1519315901367-f34ff9154487?w=1200"),
            ("Cricket Tournament Victory", "Sports", new[] { "cricket", "tournament", "victory" }, "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=1200"),
            ("Tennis Singles Final", "Sports", new[] { "tennis", "singles", "final" }, "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=1200"),
            ("Badminton Championship", "Sports", new[] { "badminton", "championship", "sports" }, "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200"),
            ("Athletics Day", "Sports", new[] { "athletics", "track", "running" }, "https://images.unsplash.com/photo-1461896836934- voices-of-the-earth?w=1200"),
            ("Volleyball Tournament", "Sports", new[] { "volleyball", "team", "tournament" }, "https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=1200"),

            // Academic Category
            ("Library Study Session", "Academic", new[] { "library", "study", "books" }, "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200"),
            ("Computer Lab Session", "Academic", new[] { "computer", "lab", "coding" }, "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200"),
            ("Chemistry Lab Experiment", "Academic", new[] { "chemistry", "lab", "experiment" }, "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1200"),
            ("Guest Lecture Series", "Academic", new[] { "lecture", "guest", "seminar" }, "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200"),
            ("Research Presentation", "Academic", new[] { "research", "presentation", "thesis" }, "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=1200"),
            ("Workshop on AI/ML", "Academic", new[] { "workshop", "AI", "machine learning" }, "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200"),

            // Campus Life Category
            ("Campus Main Building", "General", new[] { "campus", "building", "architecture" }, "https://images.unsplash.com/photo-1562774053-701939374585?w=1200"),
            ("Student Lounge Area", "General", new[] { "lounge", "students", "hangout" }, "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200"),
            ("Campus Garden View", "General", new[] { "garden", "nature", "campus" }, "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200"),
            ("Cafeteria During Lunch", "General", new[] { "cafeteria", "food", "students" }, "https://images.unsplash.com/photo-1567521464027-f127ff144326?w=1200"),
            ("Sunset at Campus", "General", new[] { "sunset", "evening", "beautiful" }, "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=1200"),
            ("Campus Aerial View", "General", new[] { "aerial", "drone", "campus" }, "https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?w=1200"),

            // Media Club Category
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

            // Randomly assign to media club members or admin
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

            // Create image with varied dates over the past 3 months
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
                IsApproved = random.NextDouble() > 0.1, // 90% approved
                FileSizeBytes = random.Next(500000, 5000000), // 500KB to 5MB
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

        await _context.Set<MediaGalleryImage>().AddRangeAsync(galleryImages);
        await _context.SaveChangesAsync();

        _logger.LogInformation("[Seeder] ✅ Created {Count} media gallery images", galleryImages.Count);
    }

    private async Task SeedEventFunctionsAsync()
    {
        var hasSeededEvents = await _context.EventFunctions
            .AnyAsync(e => e.CloudinaryPublicId != null && e.CloudinaryPublicId.StartsWith("seed_event_"));

        if (hasSeededEvents)
        {
            _logger.LogInformation("[Seeder] Event function sample data already exists, skipping...");
            return;
        }

        var seedUser = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == "event.seeder@universe.edu");

        if (seedUser == null)
        {
            seedUser = await _context.Users.FirstOrDefaultAsync();
        }

        if (seedUser == null)
        {
            seedUser = new User
            {
                Email = "event.seeder@universe.edu",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Seeder@123"),
                FirstName = "Event",
                LastName = "Seeder",
                Username = "event_seeder",
                Role = UserRoles.NormalStudent,
                IsActive = true,
                IsFirstLogin = false,
                MustChangePassword = false,
                EmailVerified = true,
                ApprovalStatus = "approved",
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(seedUser);
            await _context.SaveChangesAsync();
            _logger.LogInformation("[Seeder] ✅ Created event seeder user: {Email}", seedUser.Email);
        }

        var now = DateTime.UtcNow;

        var sampleEvents = new List<EventFunction>
        {
            new()
            {
                Name = "Innovation Sprint 2026",
                Description = "A 24-hour innovation challenge where students solve real campus problems with mentor guidance.",
                EventDate = now.AddDays(12),
                EndDate = now.AddDays(12).AddHours(8),
                Venue = "Innovation Hub - Hall A",
                Status = EventFunctionStatus.Open,
                Category = EventCategory.Career,
                ImageUrl = "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200",
                ThumbnailUrl = "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400",
                CloudinaryPublicId = "seed_event_innovation_sprint_2026",
                MaxAttendees = 180,
                RegistrationRequired = true,
                RegistrationDeadline = now.AddDays(10),
                IsFeatured = true,
                IsPublic = true,
                CreatedByUserId = seedUser.Id,
                CreatedAt = now.AddDays(-2)
            },
            new()
            {
                Name = "Cultural Fusion Night",
                Description = "An evening of dance, drama, and music performances from student communities.",
                EventDate = now.AddDays(18),
                EndDate = now.AddDays(18).AddHours(4),
                Venue = "Main Auditorium",
                Status = EventFunctionStatus.Open,
                Category = EventCategory.Cultural,
                ImageUrl = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200",
                ThumbnailUrl = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400",
                CloudinaryPublicId = "seed_event_cultural_fusion_night",
                MaxAttendees = 600,
                RegistrationRequired = true,
                RegistrationDeadline = now.AddDays(16),
                IsFeatured = true,
                IsPublic = true,
                CreatedByUserId = seedUser.Id,
                CreatedAt = now.AddDays(-4)
            },
            new()
            {
                Name = "Inter-Faculty Futsal Cup",
                Description = "Knockout futsal tournament featuring teams from all faculties.",
                EventDate = now.AddDays(26),
                EndDate = now.AddDays(26).AddHours(6),
                Venue = "Sports Complex - Indoor Court 2",
                Status = EventFunctionStatus.Planning,
                Category = EventCategory.Sports,
                ImageUrl = "https://images.unsplash.com/photo-1579952363873-27d3bfad9c0d?w=1200",
                ThumbnailUrl = "https://images.unsplash.com/photo-1579952363873-27d3bfad9c0d?w=400",
                CloudinaryPublicId = "seed_event_inter_faculty_futsal_cup",
                MaxAttendees = 320,
                RegistrationRequired = true,
                RegistrationDeadline = now.AddDays(21),
                IsFeatured = false,
                IsPublic = true,
                CreatedByUserId = seedUser.Id,
                CreatedAt = now.AddDays(-1)
            },
            new()
            {
                Name = "AI Research Colloquium",
                Description = "Faculty and student researchers present ongoing work in AI and machine learning.",
                EventDate = now.AddDays(8),
                EndDate = now.AddDays(8).AddHours(3),
                Venue = "Engineering Seminar Room 3",
                Status = EventFunctionStatus.Open,
                Category = EventCategory.Academic,
                ImageUrl = "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200",
                ThumbnailUrl = "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400",
                CloudinaryPublicId = "seed_event_ai_research_colloquium",
                MaxAttendees = 140,
                RegistrationRequired = true,
                RegistrationDeadline = now.AddDays(7),
                IsFeatured = false,
                IsPublic = true,
                CreatedByUserId = seedUser.Id,
                CreatedAt = now.AddDays(-3)
            },
            new()
            {
                Name = "Community Outreach Drive",
                Description = "A social impact program with volunteering, donation booths, and neighborhood outreach.",
                EventDate = now.AddDays(-9),
                EndDate = now.AddDays(-9).AddHours(5),
                Venue = "City Outreach Center",
                Status = EventFunctionStatus.Completed,
                Category = EventCategory.Social,
                ImageUrl = "https://images.unsplash.com/photo-1469571486292-b53601020f90?w=1200",
                ThumbnailUrl = "https://images.unsplash.com/photo-1469571486292-b53601020f90?w=400",
                CloudinaryPublicId = "seed_event_community_outreach_drive",
                MaxAttendees = 220,
                RegistrationRequired = true,
                RegistrationDeadline = now.AddDays(-11),
                IsFeatured = false,
                IsPublic = true,
                CreatedByUserId = seedUser.Id,
                CreatedAt = now.AddDays(-20)
            },
            new()
            {
                Name = "Startup Stories Panel",
                Description = "Founders and alumni share startup journeys and practical lessons for student entrepreneurs.",
                EventDate = now.AddDays(-21),
                EndDate = now.AddDays(-21).AddHours(2),
                Venue = "Business School Lecture Theatre",
                Status = EventFunctionStatus.Completed,
                Category = EventCategory.Career,
                ImageUrl = "https://images.unsplash.com/photo-1515169067868-5387ec356754?w=1200",
                ThumbnailUrl = "https://images.unsplash.com/photo-1515169067868-5387ec356754?w=400",
                CloudinaryPublicId = "seed_event_startup_stories_panel",
                MaxAttendees = 250,
                RegistrationRequired = true,
                RegistrationDeadline = now.AddDays(-23),
                IsFeatured = false,
                IsPublic = true,
                CreatedByUserId = seedUser.Id,
                CreatedAt = now.AddDays(-35)
            }
        };

        await _context.EventFunctions.AddRangeAsync(sampleEvents);
        await _context.SaveChangesAsync();

        _logger.LogInformation("[Seeder] ✅ Created {Count} event functions", sampleEvents.Count);
    }
}
