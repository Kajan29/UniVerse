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

        // Seed admin account
        await SeedAdminAsync();
        
        // Seed test users for development
        await SeedTestUsersAsync();

        _logger.LogInformation("========================================");
        _logger.LogInformation("  Database Seeding Complete!");
        _logger.LogInformation("========================================");
    }
    
    private async Task SeedTestUsersAsync()
    {
        // Check if users already exist
        if (await _context.Users.AnyAsync())
        {
            _logger.LogInformation("[Seeder] Users already exist. Skipping test user creation.");
            return;
        }

        _logger.LogInformation("[Seeder] Creating test users...");
        
        var testUsers = new[]
        {
            new { FirstName = "John", LastName = "Smith", Email = "john.smith@test.edu", Department = "Computer Science" },
            new { FirstName = "Emma", LastName = "Johnson", Email = "emma.johnson@test.edu", Department = "Information Technology" },
            new { FirstName = "Michael", LastName = "Williams", Email = "michael.williams@test.edu", Department = "Computer Science" },
            new { FirstName = "Sarah", LastName = "Brown", Email = "sarah.brown@test.edu", Department = "Business Administration" },
            new { FirstName = "David", LastName = "Jones", Email = "david.jones@test.edu", Department = "Engineering" },
        };

        foreach (var testUser in testUsers)
        {
            var username = testUser.Email.Split('@')[0];
            var user = new User
            {
                Email = testUser.Email,
                Username = username,
                StudentId = $"STU{new Random().Next(10000, 99999)}",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Test@1234"),
                FirstName = testUser.FirstName,
                LastName = testUser.LastName,
                Department = testUser.Department,
                Role = UserRoles.NormalStudent,
                ClubPosition = ClubPositions.None,
                EmailVerified = true,
                ApprovalStatus = "approved",
                IsActive = true,
                MustChangePassword = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(user);
        }

        await _context.SaveChangesAsync();
        _logger.LogInformation("[Seeder] ✅ Created {Count} test users", testUsers.Length);
    }

    private async Task SeedAdminAsync()
    {
        var adminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL")
                        ?? _config["Admin:Email"];
        if (string.IsNullOrEmpty(adminEmail))
        {
            _logger.LogInformation("[Seeder] No ADMIN_EMAIL configured. Skipping auto-admin creation.");
            return;
        }

        // Check if any admin exists
        if (await _adminRepo.AnyExistsAsync())
        {
            _logger.LogInformation("[Seeder] Admin already exists. Skipping auto-admin creation.");
            return;
        }

        var rawPassword = GenerateSecurePassword();
        var admin = new AdminModel
        {
            Email = adminEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(rawPassword),
            FirstName = "System",
            LastName = "Admin",
            Department = "Administration",
            Role = "superadmin",
            IsActive = true,
            IsFirstLogin = true,
            MustChangePassword = true,
            EmailVerified = true,
            ApprovalStatus = "approved",
            CreatedAt = DateTime.UtcNow
        };

        await _adminRepo.CreateAsync(admin);
        _logger.LogInformation("[Seeder] ✅ Super Admin created: {Email}", adminEmail);

        // Send credentials via email
        try
        {
            await _emailService.SendAdminCredentialsAsync(adminEmail, "System Admin", rawPassword, true);
            _logger.LogInformation("[Seeder] ✅ Admin credentials sent to {Email}", adminEmail);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] ⚠ Failed to email admin credentials. Logging password as fallback.");
            _logger.LogWarning("[Seeder] Admin Password: {Password}", rawPassword);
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
