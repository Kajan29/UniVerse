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

    private static string GenerateSecurePassword()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";
        var random = new Random();
        return new string(Enumerable.Repeat(chars, 12).Select(s => s[random.Next(s.Length)]).ToArray());
    }
}
