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
        try
        {
            await SeedAdminAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] Admin seeding failed - admin may already exist");
        }
        
        // Seed test users for development
        try
        {
            await SeedTestUsersAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Seeder] Test user seeding failed");
        }

        _logger.LogInformation("========================================");
        _logger.LogInformation("  Database Seeding Complete!");
        _logger.LogInformation("========================================");
    }
    
    private async Task SeedTestUsersAsync()
    {
        // Check if we already have enough users (at least 1000)
        var existingCount = await _context.Users.CountAsync();
        if (existingCount >= 1000)
        {
            _logger.LogInformation("[Seeder] Already have {Count} users. Skipping bulk user creation.", existingCount);
            return;
        }

        _logger.LogInformation("[Seeder] Creating 1000+ sample users for charts...");
        
        var random = new Random(42); // Fixed seed for reproducibility
        var departments = new[] { "Computer Science", "Information Technology", "Business Administration", "Engineering", "Mathematics", "Physics", "Chemistry", "Biology", "Economics", "Psychology" };
        var firstNames = new[] { "John", "Emma", "Michael", "Sarah", "David", "Jessica", "James", "Emily", "Robert", "Ashley", "William", "Amanda", "Daniel", "Stephanie", "Matthew", "Jennifer", "Christopher", "Nicole", "Andrew", "Rachel", "Joshua", "Lauren", "Anthony", "Melissa", "Joseph", "Brittany", "Ryan", "Kimberly", "Kevin", "Samantha", "Brian", "Christina", "Justin", "Amber", "Brandon", "Michelle", "Tyler", "Heather", "Jonathan", "Megan", "Eric", "Kayla", "Aaron", "Courtney", "Adam", "Danielle", "Jason", "Rebecca", "Nicholas", "Tiffany" };
        var lastNames = new[] { "Smith", "Johnson", "Williams", "Brown", "Jones", "Davis", "Miller", "Wilson", "Moore", "Taylor", "Anderson", "Thomas", "Jackson", "White", "Harris", "Martin", "Thompson", "Garcia", "Martinez", "Robinson", "Clark", "Rodriguez", "Lewis", "Lee", "Walker", "Hall", "Allen", "Young", "King", "Wright", "Lopez", "Hill", "Scott", "Green", "Adams", "Baker", "Gonzalez", "Nelson", "Carter", "Mitchell", "Perez", "Roberts", "Turner", "Phillips", "Campbell", "Parker", "Evans", "Edwards", "Collins", "Stewart" };
        
        var usersToCreate = 1000 - existingCount;
        var baseDate = DateTime.UtcNow.AddMonths(-12); // Start from 12 months ago
        
        // Distribute users across the past 12 months with growth trend
        var usersList = new List<User>();
        var clubMembershipsList = new List<ClubMembership>();
        
        for (int i = 0; i < usersToCreate; i++)
        {
            var firstName = firstNames[random.Next(firstNames.Length)];
            var lastName = lastNames[random.Next(lastNames.Length)];
            var department = departments[random.Next(departments.Length)];
            var studentNum = existingCount + i + 1;
            var email = $"{firstName.ToLower()}.{lastName.ToLower()}{studentNum}@university.edu";
            var username = $"{firstName.ToLower()}{lastName.ToLower()}{studentNum}";
            
            // Create date distributed over 12 months with increasing trend (more recent = more users)
            var monthOffset = random.Next(0, 12);
            // Weight towards recent months
            if (random.NextDouble() > 0.3)
            {
                monthOffset = random.Next(0, 6); // 70% of users created in last 6 months
            }
            var createdAt = baseDate.AddMonths(12 - monthOffset).AddDays(random.Next(0, 28)).AddHours(random.Next(0, 24));
            
            var isActive = random.NextDouble() > 0.05; // 95% active
            var isBlocked = !isActive && random.NextDouble() > 0.5; // Half of inactive are blocked
            
            var user = new User
            {
                Email = email,
                Username = username,
                StudentId = $"STU{100000 + studentNum:D6}",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Test@1234"),
                FirstName = firstName,
                LastName = lastName,
                Department = department,
                Role = UserRoles.NormalStudent,
                ClubPosition = ClubPositions.None,
                EmailVerified = true,
                ApprovalStatus = "approved",
                IsActive = isActive,
                AccountLocked = isBlocked,
                MustChangePassword = false,
                CreatedAt = createdAt,
                LastLoginAt = isActive ? createdAt.AddDays(random.Next(1, 30)) : null
            };

            usersList.Add(user);
        }
        
        // Bulk insert users
        await _context.Users.AddRangeAsync(usersList);
        await _context.SaveChangesAsync();
        
        _logger.LogInformation("[Seeder] Created {Count} users", usersList.Count);
        
        // Now add club memberships to some users
        var allUsers = await _context.Users.ToListAsync();
        var clubTypes = new[] { Clubs.MediaClub, Clubs.SportsClub, Clubs.EventManagement };
        var positions = new[] { ClubPositions.Member, ClubPositions.Member, ClubPositions.Member, ClubPositions.Treasurer, ClubPositions.Secretary, ClubPositions.VicePresident, ClubPositions.President };
        
        // Add club memberships to ~40% of users
        foreach (var user in allUsers)
        {
            if (random.NextDouble() < 0.4) // 40% chance of being in a club
            {
                var numClubs = random.NextDouble() < 0.7 ? 1 : (random.NextDouble() < 0.9 ? 2 : 3); // Most in 1 club, some in 2-3
                var assignedClubs = new HashSet<string>();
                
                for (int c = 0; c < numClubs; c++)
                {
                    var clubType = clubTypes[random.Next(clubTypes.Length)];
                    if (assignedClubs.Contains(clubType)) continue;
                    assignedClubs.Add(clubType);
                    
                    var position = positions[random.Next(positions.Length)];
                    
                    // Only one leadership position per user across all clubs
                    if (position != ClubPositions.Member && clubMembershipsList.Any(m => m.UserId == user.Id && m.Position != ClubPositions.Member))
                    {
                        position = ClubPositions.Member;
                    }
                    
                    clubMembershipsList.Add(new ClubMembership
                    {
                        UserId = user.Id,
                        ClubType = clubType,
                        Position = position,
                        JoinedAt = user.CreatedAt.AddDays(random.Next(1, 30)),
                        IsActive = true
                    });
                }
            }
        }
        
        if (clubMembershipsList.Any())
        {
            await _context.ClubMemberships.AddRangeAsync(clubMembershipsList);
            await _context.SaveChangesAsync();
            _logger.LogInformation("[Seeder] Created {Count} club memberships", clubMembershipsList.Count);
        }
        
        _logger.LogInformation("[Seeder] ✅ Sample data creation complete!");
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
