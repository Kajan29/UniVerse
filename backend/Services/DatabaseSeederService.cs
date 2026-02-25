using UniVerse.Api.Data;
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
        // Ensure database is created
        await _context.Database.EnsureCreatedAsync();

        // Auto-create admin if ADMIN_EMAIL is configured and no admin exists
        await SeedAdminAsync();

        // Seed default clubs
        await SeedDefaultClubsAsync();
    }

    private async Task SeedAdminAsync()
    {
        var adminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL")
                        ?? _config["Admin:Email"];
        if (string.IsNullOrEmpty(adminEmail))
        {
            _logger.LogInformation("No ADMIN_EMAIL configured. Skipping auto-admin creation.");
            return;
        }

        // Check if any admin exists
        if (await _adminRepo.AnyExistsAsync())
        {
            _logger.LogInformation("Admin already exists. Skipping auto-admin creation.");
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
            AccessLevel = "full",
            IsActive = true,
            MustChangePassword = true,
            EmailVerified = true,
            ApprovalStatus = "approved"
        };

        await _adminRepo.CreateAsync(admin);
        _logger.LogInformation("System admin created with email: {Email}", adminEmail);

        // Send credentials via email
        try
        {
            await _emailService.SendCredentialsEmailAsync(adminEmail, "System Admin", adminEmail, rawPassword, "Admin");
            _logger.LogInformation("Admin credentials sent to {Email}", adminEmail);
        }
        catch (Exception ex)
        {
            // Log but don't fail — also log the password to console as fallback
            _logger.LogWarning(ex, "Failed to send admin credentials via email. Password: {Password}", rawPassword);
        }
    }

    private async Task SeedDefaultClubsAsync()
    {
        if (_context.Clubs.Any())
            return;

        var clubs = new[]
        {
            new Models.Club.Club { Name = "Media Club", Description = "Photography, videography, and media content creation" },
            new Models.Club.Club { Name = "Sports Club", Description = "Sports events and athletics coordination" },
            new Models.Club.Club { Name = "Event Management", Description = "University event planning and coordination" }
        };

        _context.Clubs.AddRange(clubs);
        await _context.SaveChangesAsync();
        _logger.LogInformation("Default clubs seeded: {Clubs}", string.Join(", ", clubs.Select(c => c.Name)));
    }

    private static string GenerateSecurePassword()
    {
        const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const string lower = "abcdefghjkmnpqrstuvwxyz";
        const string digits = "23456789";
        const string special = "!@#$%";
        var random = new Random();

        var password = new char[14];
        password[0] = upper[random.Next(upper.Length)];
        password[1] = lower[random.Next(lower.Length)];
        password[2] = digits[random.Next(digits.Length)];
        password[3] = special[random.Next(special.Length)];

        var allChars = upper + lower + digits + special;
        for (int i = 4; i < 14; i++)
            password[i] = allChars[random.Next(allChars.Length)];

        for (int i = password.Length - 1; i > 0; i--)
        {
            int j = random.Next(i + 1);
            (password[i], password[j]) = (password[j], password[i]);
        }

        return new string(password);
    }
}
