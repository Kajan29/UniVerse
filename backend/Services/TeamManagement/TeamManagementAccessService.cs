using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface ITeamManagementAccessService
{
    Task<string> GetUserRoleInTeamAsync(int userId, int teamId);
    Task EnsureTeamMemberAsync(int userId, int teamId);
    Task EnsureCaptainAsync(int userId, int teamId);
    Task EnsureCaptainOrCoachAsync(int userId, int teamId);
    Task EnsurePresidentAsync(int userId, int teamId);
    Task EnsureCoachAsync(int userId, int teamId);
    Task EnsureBookingApproverAsync(int userId, int teamId);
    Task<int?> GetCoachUserIdAsync(int teamId);
    Task<int?> GetTeamIdByUserAsync(int userId);
}

public class TeamManagementAccessService : ITeamManagementAccessService
{
    private readonly AppDbContext _context;

    public TeamManagementAccessService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<string> GetUserRoleInTeamAsync(int userId, int teamId)
    {
        var membership = await _context.TeamManagementMemberships
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && x.TeamId == teamId && x.IsActive);

        return membership?.Role ?? TeamManagementRoles.NormalStudent;
    }

    public async Task EnsureTeamMemberAsync(int userId, int teamId)
    {
        var role = await GetUserRoleInTeamAsync(userId, teamId);
        if (!TeamManagementRoles.IsTeamRole(role))
        {
            throw new InvalidOperationException("Only team members can access this resource.");
        }
    }

    public async Task EnsureCaptainAsync(int userId, int teamId)
    {
        var role = await GetUserRoleInTeamAsync(userId, teamId);
        if (role != TeamManagementRoles.Captain)
        {
            throw new InvalidOperationException("Only captain can perform this action.");
        }
    }

    public async Task EnsureCoachAsync(int userId, int teamId)
    {
        var role = await GetUserRoleInTeamAsync(userId, teamId);
        if (role != TeamManagementRoles.Coach)
        {
            throw new InvalidOperationException("Only coach can perform this action.");
        }
    }

    public async Task EnsureCaptainOrCoachAsync(int userId, int teamId)
    {
        var role = await GetUserRoleInTeamAsync(userId, teamId);
        if (role != TeamManagementRoles.Captain && role != TeamManagementRoles.Coach)
        {
            throw new InvalidOperationException("Only captain or coach can perform this action.");
        }
    }

    public async Task EnsurePresidentAsync(int userId, int teamId)
    {
        var role = await GetUserRoleInTeamAsync(userId, teamId);
        if (role != TeamManagementRoles.President)
        {
            throw new InvalidOperationException("Only president can perform this action.");
        }
    }

    public async Task EnsureBookingApproverAsync(int userId, int teamId)
    {
        await EnsurePresidentAsync(userId, teamId);
    }

    public async Task<int?> GetCoachUserIdAsync(int teamId)
    {
        return await _context.TeamManagementMemberships
            .AsNoTracking()
            .Where(x => x.TeamId == teamId && x.Role == TeamManagementRoles.Coach && x.IsActive)
            .Select(x => (int?)x.UserId)
            .FirstOrDefaultAsync();
    }

    public async Task<int?> GetTeamIdByUserAsync(int userId)
    {
        return await _context.TeamManagementMemberships
            .AsNoTracking()
            .Where(x => x.UserId == userId && x.IsActive)
            .Select(x => (int?)x.TeamId)
            .FirstOrDefaultAsync();
    }
}
