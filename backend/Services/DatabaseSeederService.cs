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
}
