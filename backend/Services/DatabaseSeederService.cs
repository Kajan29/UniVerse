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
