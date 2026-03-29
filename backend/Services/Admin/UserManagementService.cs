using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;

namespace UniVerse.Api.Services.Admin;

public class UserManagementService : IUserManagementService
{
    private readonly UserRepository _userRepo;
    private readonly AdminRepository _adminRepo;
    private readonly ActivityLogRepository _activityLogRepo;
    private readonly IEmailService _emailService;
    private readonly ILogger<UserManagementService> _logger;
    private readonly AppDbContext _context;

    public UserManagementService(
        UserRepository userRepo,
        AdminRepository adminRepo,
        ActivityLogRepository activityLogRepo,
        IEmailService emailService,
        ILogger<UserManagementService> logger,
        AppDbContext context)
    {
        _userRepo = userRepo;
        _adminRepo = adminRepo;
        _activityLogRepo = activityLogRepo;
        _emailService = emailService;
        _logger = logger;
        _context = context;
    }

    public async Task<ServiceResult<UserListDto>> CreateUserAsync(AdminCreateUserDto dto, int adminId)
    {
        // Normalize email
        dto.Email = dto.Email.Trim().ToLowerInvariant();
        dto.Username = dto.Username.Trim();

        if (!UserRoles.IsValidRole(dto.Role))
            return ServiceResult<UserListDto>.Fail($"Invalid role. Must be one of: {string.Join(", ", UserRoles.AllRoles)}");

        // Check if email exists in either User or Admin table
        if (await _userRepo.EmailExistsGloballyAsync(dto.Email))
            return ServiceResult<UserListDto>.Fail("An account with this email already exists in the system.");

        if (await _userRepo.UsernameExistsAsync(dto.Username))
            return ServiceResult<UserListDto>.Fail("A user with this username already exists.");

        var rawPassword = GenerateSecurePassword();

        var user = new User
        {
            Email = dto.Email,
            Username = dto.Username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(rawPassword),
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Role = dto.Role,
            ClubPosition = "None", // Legacy field
            Department = dto.Department,
            PhoneNumber = dto.PhoneNumber,
            Address = dto.Address,
            ApprovalStatus = "approved",
            MustChangePassword = true,
            EmailVerified = true
        };

        await _userRepo.CreateAsync(user);

        // Create club memberships if provided
        if (dto.ClubMemberships != null && dto.ClubMemberships.Any())
        {
            foreach (var membership in dto.ClubMemberships)
            {
                if (!Clubs.IsValidClub(membership.ClubType))
                    continue;
                
                var clubMembership = new ClubMembership
                {
                    UserId = user.Id,
                    ClubType = membership.ClubType,
                    Position = ClubPositions.IsValidPosition(membership.Position) ? membership.Position : ClubPositions.Member,
                    JoinedAt = DateTime.UtcNow,
                    IsActive = true
                };
                _context.ClubMemberships.Add(clubMembership);
            }
            await _context.SaveChangesAsync();
        }

        // Send credentials via email
        await _emailService.SendCredentialsEmailAsync(user.Email, user.FirstName, user.Username, rawPassword, dto.Role);

        // Log activity
        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "UserCreated",
            EntityType = "User",
            EntityId = user.Id,
            Details = $"User {user.FirstName} {user.LastName} ({dto.Role}) created by admin"
        });

        return ServiceResult<UserListDto>.Ok(MapUserToDto(user));
    }

    public async Task<ServiceResult<List<UserListDto>>> GetAllUsersAsync(string? role = null, bool? isActive = null)
    {
        IEnumerable<User> users;

        if (!string.IsNullOrEmpty(role))
            users = await _userRepo.GetByRoleAsync(role);
        else
            users = await _userRepo.GetAllAsync();

        if (isActive.HasValue)
            users = users.Where(u => u.IsActive == isActive.Value);

        var list = users.Select(MapUserToDto).ToList();
        return ServiceResult<List<UserListDto>>.Ok(list);
    }

    public async Task<ServiceResult<UserListDto>> GetUserByIdAsync(int userId)
    {
        var user = await _userRepo.GetByIdAsync(userId);
        if (user == null)
            return ServiceResult<UserListDto>.Fail("User not found.");

        return ServiceResult<UserListDto>.Ok(MapUserToDto(user));
    }

    public async Task<ServiceResult> UpdateUserStatusAsync(int userId, bool isActive, int adminId)
    {
        var user = await _userRepo.GetByIdAsync(userId);
        if (user == null)
            return ServiceResult.Fail("User not found.");

        user.IsActive = isActive;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepo.UpdateAsync(user);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = isActive ? "UserActivated" : "UserDeactivated",
            EntityType = "User",
            EntityId = userId,
            Details = $"User {user.Email} {(isActive ? "activated" : "deactivated")} by admin"
        });

        return ServiceResult.Ok($"User {(isActive ? "activated" : "deactivated")} successfully.");
    }

    public async Task<ServiceResult> UpdateUserRoleAsync(int userId, string role, int adminId)
    {
        if (!UserRoles.IsValidRole(role))
            return ServiceResult.Fail($"Invalid role. Must be one of: {string.Join(", ", UserRoles.AllRoles)}");

        var user = await _userRepo.GetByIdAsync(userId);
        if (user == null)
            return ServiceResult.Fail("User not found.");

        var oldRole = user.Role;
        user.Role = role;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepo.UpdateAsync(user);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "UserRoleChanged",
            EntityType = "User",
            EntityId = userId,
            Details = $"User {user.Email} role changed from {oldRole} to {role} by admin"
        });

        return ServiceResult.Ok("User role updated successfully.");
    }

    public async Task<ServiceResult> DeleteUserAsync(int userId, int adminId)
    {
        var user = await _userRepo.GetByIdAsync(userId);
        if (user == null)
            return ServiceResult.Fail("User not found.");

        await _userRepo.DeleteAsync(userId);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "UserDeleted",
            EntityType = "User",
            EntityId = userId,
            Details = $"User {user.Email} deleted by admin"
        });

        return ServiceResult.Ok("User deleted successfully.");
    }

    public async Task<ServiceResult<DashboardStatsDto>> GetDashboardStatsAsync()
    {
        var admins = await _adminRepo.GetAllAsync();
        var totalAdmins = admins.Count();

        var totalUsers = await _userRepo.CountAsync();
        // Count users by their club memberships
        var usersWithMemberships = await _userRepo.GetAllWithMembershipsAsync();
        var normalStudentCount = usersWithMemberships.Count(u => !u.ClubMemberships.Any(m => m.IsActive));
        var mediaClubCount = usersWithMemberships.Count(u => u.ClubMemberships.Any(m => m.IsActive && m.ClubType == Clubs.MediaClub));
        var sportsClubCount = usersWithMemberships.Count(u => u.ClubMemberships.Any(m => m.IsActive && m.ClubType == Clubs.SportsClub));
        var eventManagementCount = usersWithMemberships.Count(u => u.ClubMemberships.Any(m => m.IsActive && m.ClubType == Clubs.EventManagement));

        return ServiceResult<DashboardStatsDto>.Ok(new DashboardStatsDto
        {
            TotalUsers = totalUsers,
            TotalAdmins = totalAdmins,
            NormalStudentCount = normalStudentCount,
            MediaClubCount = mediaClubCount,
            SportsClubCount = sportsClubCount,
            EventManagementCount = eventManagementCount
        });
    }

    private static UserListDto MapUserToDto(User user)
    {
        return new UserListDto
        {
            Id = user.Id,
            Email = user.Email,
            Username = user.Username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            UserType = "User",
            Role = user.ClubMemberships?.Any(m => m.IsActive) == true ? UserRoles.ClubMember : UserRoles.NormalStudent,
            ClubMemberships = user.ClubMemberships?.Where(m => m.IsActive).Select(m => new ClubMembershipDto
            {
                Id = m.Id,
                UserId = m.UserId,
                ClubType = m.ClubType,
                ClubDisplayName = Clubs.GetDisplayName(m.ClubType),
                Position = m.Position,
                PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
                JoinedAt = m.JoinedAt,
                IsActive = m.IsActive
            }).ToList() ?? new List<ClubMembershipDto>(),
            Department = user.Department,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt
        };
    }

    private static string GenerateSecurePassword()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";
        var random = new Random();
        return new string(Enumerable.Repeat(chars, 12).Select(s => s[random.Next(s.Length)]).ToArray());
    }
}
