using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Admin;

public class ClubManagementService : IClubManagementService
{
    private readonly AppDbContext _context;
    private readonly ActivityLogRepository _activityLogRepo;
    private readonly ILogger<ClubManagementService> _logger;

    public ClubManagementService(
        AppDbContext context,
        ActivityLogRepository activityLogRepo,
        ILogger<ClubManagementService> logger)
    {
        _context = context;
        _activityLogRepo = activityLogRepo;
        _logger = logger;
    }

    #region Club Operations

    public async Task<ServiceResult<List<ClubDto>>> GetAllClubsAsync()
    {
        var clubs = await _context.Clubs
            .Include(c => c.Memberships)
            .Where(c => c.IsActive)
            .ToListAsync();

        var result = clubs.Select(c => new ClubDto
        {
            Id = c.Id,
            ClubType = c.ClubType,
            Name = c.Name,
            Description = c.Description,
            IsActive = c.IsActive,
            CreatedAt = c.CreatedAt,
            MemberCount = c.Memberships.Count(m => m.IsActive)
        }).ToList();

        return ServiceResult<List<ClubDto>>.Ok(result);
    }

    public async Task<ServiceResult<ClubDto>> GetClubByIdAsync(int clubId)
    {
        var club = await _context.Clubs
            .Include(c => c.Memberships)
            .FirstOrDefaultAsync(c => c.Id == clubId);

        if (club == null)
            return ServiceResult<ClubDto>.Fail("Club not found.");

        return ServiceResult<ClubDto>.Ok(new ClubDto
        {
            Id = club.Id,
            ClubType = club.ClubType,
            Name = club.Name,
            Description = club.Description,
            IsActive = club.IsActive,
            CreatedAt = club.CreatedAt,
            MemberCount = club.Memberships.Count(m => m.IsActive)
        });
    }

    public async Task<ServiceResult<ClubSummaryDto>> GetClubSummaryAsync(string clubType)
    {
        if (!Clubs.IsValidClub(clubType))
            return ServiceResult<ClubSummaryDto>.Fail("Invalid club type.");

        var memberships = await _context.ClubMemberships
            .Include(m => m.User)
            .Where(m => m.ClubType == clubType && m.IsActive)
            .ToListAsync();

        var summary = new ClubSummaryDto
        {
            ClubType = clubType,
            ClubName = Clubs.GetDisplayName(clubType),
            TotalMembers = memberships.Count,
            ActiveMembers = memberships.Count(m => m.User?.IsActive == true)
        };

        // Get position holders
        var president = memberships.FirstOrDefault(m => m.Position == ClubPositions.President);
        var vicePresident = memberships.FirstOrDefault(m => m.Position == ClubPositions.VicePresident);
        var secretary = memberships.FirstOrDefault(m => m.Position == ClubPositions.Secretary);
        var treasurer = memberships.FirstOrDefault(m => m.Position == ClubPositions.Treasurer);

        summary.President = MapToPositionHolder(president);
        summary.VicePresident = MapToPositionHolder(vicePresident);
        summary.Secretary = MapToPositionHolder(secretary);
        summary.Treasurer = MapToPositionHolder(treasurer);
        summary.RegularMemberCount = memberships.Count(m => m.Position == ClubPositions.Member);

        // Position availability
        summary.PresidentAvailable = president == null;
        summary.VicePresidentAvailable = vicePresident == null;
        summary.SecretaryAvailable = secretary == null;
        summary.TreasurerAvailable = treasurer == null;

        return ServiceResult<ClubSummaryDto>.Ok(summary);
    }

    public async Task<ServiceResult<List<ClubSummaryDto>>> GetAllClubSummariesAsync()
    {
        var summaries = new List<ClubSummaryDto>();

        foreach (var clubType in Clubs.AllClubs)
        {
            var result = await GetClubSummaryAsync(clubType);
            if (result.Success && result.Data != null)
                summaries.Add(result.Data);
        }

        return ServiceResult<List<ClubSummaryDto>>.Ok(summaries);
    }

    #endregion

    #region Position Assignment

    public async Task<ServiceResult<ClubMembershipDto>> AssignPositionAsync(AssignClubPositionDto dto, int adminId)
    {
        // Validate inputs
        if (!Clubs.IsValidClub(dto.ClubType))
            return ServiceResult<ClubMembershipDto>.Fail($"Invalid club type. Must be one of: {string.Join(", ", Clubs.AllClubs)}");

        if (!ClubPositions.IsValidClubPosition(dto.Position))
            return ServiceResult<ClubMembershipDto>.Fail($"Invalid position. Must be one of: {string.Join(", ", ClubPositions.ClubOnlyPositions)}");

        // Validate the assignment
        var validationResult = await ValidatePositionAssignmentAsync(dto.UserId, dto.ClubType, dto.Position);
        
        // Handle replace existing holder scenario
        if (!validationResult.Success || !validationResult.Data!.IsValid)
        {
            // If position is taken but ReplaceExisting is true, we can proceed
            if (dto.ReplaceExisting && validationResult.Data?.PositionAlreadyTaken == true && validationResult.Data?.CanReplaceCurrentHolder == true)
            {
                // Demote current holder to Member
                var currentHolderMembership = await _context.ClubMemberships
                    .Include(m => m.User)
                    .FirstOrDefaultAsync(m => m.ClubType == dto.ClubType && m.Position == dto.Position && m.IsActive);
                
                if (currentHolderMembership != null)
                {
                    var oldHolderName = $"{currentHolderMembership.User?.FirstName} {currentHolderMembership.User?.LastName}";
                    var oldPosition = currentHolderMembership.Position;
                    
                    currentHolderMembership.Position = ClubPositions.Member;
                    currentHolderMembership.PositionUpdatedAt = DateTime.UtcNow;
                    
                    // Log the demotion
                    await _activityLogRepo.CreateAsync(new ActivityLog
                    {
                        PerformedByUserId = adminId,
                        PerformedByUserType = "Admin",
                        Action = "ClubPositionDemoted",
                        EntityType = "ClubMembership",
                        EntityId = currentHolderMembership.Id,
                        Details = $"Demoted {oldHolderName} from {ClubPositions.GetDisplayName(oldPosition)} to Member in {Clubs.GetDisplayName(dto.ClubType)} (replaced by new assignment)"
                    });
                    
                    _logger.LogInformation("User {UserId} demoted from {OldPosition} to Member in {Club} by admin {AdminId} (replacement)", 
                        currentHolderMembership.UserId, oldPosition, dto.ClubType, adminId);
                }
            }
            else
            {
                var errors = validationResult.Data?.Errors ?? new List<string> { validationResult.Message };
                return ServiceResult<ClubMembershipDto>.Fail(string.Join(" ", errors));
            }
        }

        var user = await _context.Users
            .Include(u => u.ClubMemberships)
            .FirstOrDefaultAsync(u => u.Id == dto.UserId);

        if (user == null)
            return ServiceResult<ClubMembershipDto>.Fail("User not found.");

        // Check if user already has membership in this club (inactive or active)
        var existingMembership = user.ClubMemberships.FirstOrDefault(m => m.ClubType == dto.ClubType);
        
        ClubMembership membership;
        
        if (existingMembership != null)
        {
            if (existingMembership.IsActive)
            {
                // Update existing active membership position
                existingMembership.Position = dto.Position;
                existingMembership.PositionUpdatedAt = DateTime.UtcNow;
                membership = existingMembership;
            }
            else
            {
                // Reactivate inactive membership
                existingMembership.IsActive = true;
                existingMembership.Position = dto.Position;
                existingMembership.PositionUpdatedAt = DateTime.UtcNow;
                membership = existingMembership;
            }
        }
        else
        {
            // Create new membership
            membership = new ClubMembership
            {
                UserId = dto.UserId,
                ClubType = dto.ClubType,
                Position = dto.Position,
                JoinedAt = DateTime.UtcNow,
                IsActive = true
            };
            _context.ClubMemberships.Add(membership);
        }

        // Update user role if becoming a club member
        if (user.Role == UserRoles.NormalStudent)
        {
            user.Role = UserRoles.ClubMember;
        }

        await _context.SaveChangesAsync();

        // Log activity
        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubPositionAssigned",
            EntityType = "ClubMembership",
            EntityId = membership.Id,
            Details = $"Assigned {user.FirstName} {user.LastName} as {ClubPositions.GetDisplayName(dto.Position)} in {Clubs.GetDisplayName(dto.ClubType)}"
        });

        _logger.LogInformation("User {UserId} assigned as {Position} in {Club} by admin {AdminId}", 
            dto.UserId, dto.Position, dto.ClubType, adminId);

        return ServiceResult<ClubMembershipDto>.Ok(MapToMembershipDto(membership));
    }

    public async Task<ServiceResult<ClubMembershipDto>> UpdatePositionAsync(int membershipId, string newPosition, bool replaceExisting, int adminId)
    {
        if (!ClubPositions.IsValidClubPosition(newPosition))
            return ServiceResult<ClubMembershipDto>.Fail($"Invalid position. Must be one of: {string.Join(", ", ClubPositions.ClubOnlyPositions)}");

        var membership = await _context.ClubMemberships
            .Include(m => m.User)
            .ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId);

        if (membership == null)
            return ServiceResult<ClubMembershipDto>.Fail("Membership not found.");

        // Validate if changing to a high position
        if (ClubPositions.IsLeadershipPosition(newPosition))
        {
            // Check if user has leadership in another club
            var hasLeadershipElsewhere = membership.User!.ClubMemberships
                .Any(m => m.IsActive && m.Id != membershipId && ClubPositions.IsLeadershipPosition(m.Position));

            if (hasLeadershipElsewhere)
            {
                var existingHighPos = membership.User.ClubMemberships
                    .First(m => m.IsActive && m.Id != membershipId && ClubPositions.IsLeadershipPosition(m.Position));
                return ServiceResult<ClubMembershipDto>.Fail(
                    $"This user already holds a high position ({ClubPositions.GetDisplayName(existingHighPos.Position)}) in {Clubs.GetDisplayName(existingHighPos.ClubType)}. They can only be a Member in other clubs.");
            }

            // Check if this position is already taken in this club
            var currentHolder = await _context.ClubMemberships
                .Include(m => m.User)
                .FirstOrDefaultAsync(m => m.Id != membershipId && m.ClubType == membership.ClubType && m.Position == newPosition && m.IsActive);

            if (currentHolder != null)
            {
                if (replaceExisting)
                {
                    // Demote current holder to Member
                    var oldHolderName = $"{currentHolder.User?.FirstName} {currentHolder.User?.LastName}";
                    currentHolder.Position = ClubPositions.Member;
                    currentHolder.PositionUpdatedAt = DateTime.UtcNow;
                    
                    // Log the demotion
                    await _activityLogRepo.CreateAsync(new ActivityLog
                    {
                        PerformedByUserId = adminId,
                        PerformedByUserType = "Admin",
                        Action = "ClubPositionDemoted",
                        EntityType = "ClubMembership",
                        EntityId = currentHolder.Id,
                        Details = $"Demoted {oldHolderName} from {ClubPositions.GetDisplayName(newPosition)} to Member in {Clubs.GetDisplayName(membership.ClubType)} (replaced)"
                    });
                    
                    _logger.LogInformation("User {UserId} demoted from {Position} to Member in {Club} by admin {AdminId} (replacement)", 
                        currentHolder.UserId, newPosition, membership.ClubType, adminId);
                }
                else
                {
                    return ServiceResult<ClubMembershipDto>.Fail(
                        $"The {ClubPositions.GetDisplayName(newPosition)} position in {Clubs.GetDisplayName(membership.ClubType)} is already held by {currentHolder.User?.FirstName} {currentHolder.User?.LastName}.");
                }
            }
        }

        var oldPosition = membership.Position;
        membership.Position = newPosition;
        membership.PositionUpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // Log activity
        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubPositionUpdated",
            EntityType = "ClubMembership",
            EntityId = membership.Id,
            Details = $"Changed {membership.User?.FirstName} {membership.User?.LastName} from {ClubPositions.GetDisplayName(oldPosition)} to {ClubPositions.GetDisplayName(newPosition)} in {Clubs.GetDisplayName(membership.ClubType)}"
        });

        _logger.LogInformation("Membership {MembershipId} position changed from {OldPosition} to {NewPosition} by admin {AdminId}",
            membershipId, oldPosition, newPosition, adminId);

        return ServiceResult<ClubMembershipDto>.Ok(MapToMembershipDto(membership));
    }

    public async Task<ServiceResult> RemoveMembershipAsync(int membershipId, int adminId)
    {
        var membership = await _context.ClubMemberships
            .Include(m => m.User)
            .ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId);

        if (membership == null)
            return ServiceResult.Fail("Membership not found.");

        var userName = $"{membership.User?.FirstName} {membership.User?.LastName}";
        var clubName = Clubs.GetDisplayName(membership.ClubType);
        var position = ClubPositions.GetDisplayName(membership.Position);

        // Deactivate rather than delete
        membership.IsActive = false;
        
        // Check if user has any other active memberships
        var hasOtherMemberships = membership.User!.ClubMemberships
            .Any(m => m.IsActive && m.Id != membershipId);

        if (!hasOtherMemberships)
        {
            membership.User.Role = UserRoles.NormalStudent;
        }

        await _context.SaveChangesAsync();

        // Log activity
        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubMembershipRemoved",
            EntityType = "ClubMembership",
            EntityId = membershipId,
            Details = $"Removed {userName} ({position}) from {clubName}"
        });

        _logger.LogInformation("Membership {MembershipId} removed by admin {AdminId}", membershipId, adminId);

        return ServiceResult.Ok($"Successfully removed {userName} from {clubName}.");
    }

    #endregion

    #region Validation

    public async Task<ServiceResult<PositionValidationResult>> ValidatePositionAssignmentAsync(int userId, string clubType, string position)
    {
        var result = new PositionValidationResult { IsValid = true };

        // Check if user exists
        var user = await _context.Users
            .Include(u => u.ClubMemberships.Where(m => m.IsActive))
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
        {
            result.IsValid = false;
            result.Errors.Add("User not found.");
            result.Message = "User not found.";
            return ServiceResult<PositionValidationResult>.Ok(result);
        }

        if (!user.IsActive)
        {
            result.IsValid = false;
            result.Errors.Add("User account is not active.");
            result.Message = "User account is not active.";
            return ServiceResult<PositionValidationResult>.Ok(result);
        }

        // Check if user is already in this club
        var existingMembership = user.ClubMemberships.FirstOrDefault(m => m.ClubType == clubType);
        if (existingMembership != null)
        {
            result.UserAlreadyInClub = true;
            var existingRank = ClubPositions.GetHierarchyRank(existingMembership.Position);
            var requestedRank = ClubPositions.GetHierarchyRank(position);

            if (existingRank < requestedRank)
            {
                result.IsValid = false;
                result.Errors.Add(
                    $"This user already holds a higher position ({ClubPositions.GetDisplayName(existingMembership.Position)}) in {Clubs.GetDisplayName(clubType)}. Please choose a member or a lower/equal position.");
                result.Message = result.Errors.First();
                return ServiceResult<PositionValidationResult>.Ok(result);
            }

            if (existingMembership.Position == position)
            {
                result.Warnings.Add($"User is already assigned as {ClubPositions.GetDisplayName(position)} in {Clubs.GetDisplayName(clubType)}.");
            }
            else
            {
                result.Warnings.Add($"User is already a member of {Clubs.GetDisplayName(clubType)} as {ClubPositions.GetDisplayName(existingMembership.Position)}. Position will be updated.");
            }
        }

        // If assigning a high position, apply business rules
        if (ClubPositions.IsLeadershipPosition(position))
        {
            // Rule 1: Check if user already has a high position in ANY club
            var existingHighPosition = user.ClubMemberships
                .FirstOrDefault(m => ClubPositions.IsLeadershipPosition(m.Position) && m.ClubType != clubType);

            if (existingHighPosition != null)
            {
                result.IsValid = false;
                result.UserHasHighPositionElsewhere = true;
                result.ExistingHighPositionClub = Clubs.GetDisplayName(existingHighPosition.ClubType);
                result.ExistingHighPosition = ClubPositions.GetDisplayName(existingHighPosition.Position);
                result.Errors.Add($"This user already holds a high position ({result.ExistingHighPosition}) in {result.ExistingHighPositionClub}. A user can only hold ONE high position across all clubs.");
                result.Message = result.Errors.First();
                return ServiceResult<PositionValidationResult>.Ok(result);
            }

            // Rule 2: Check if this high position is already taken in this club
            var positionHolder = await _context.ClubMemberships
                .Include(m => m.User)
                .Where(m => m.ClubType == clubType && m.Position == position && m.IsActive && m.UserId != userId)
                .FirstOrDefaultAsync();

            if (positionHolder != null)
            {
                result.IsValid = false;
                result.PositionAlreadyTaken = true;
                result.CurrentHolderId = positionHolder.UserId;
                result.CurrentHolderName = $"{positionHolder.User?.FirstName} {positionHolder.User?.LastName}";
                result.CanReplaceCurrentHolder = true; // Admin can replace
                result.Errors.Add($"The {ClubPositions.GetDisplayName(position)} position in {Clubs.GetDisplayName(clubType)} is already held by {result.CurrentHolderName}.");
                result.Message = result.Errors.First();
                return ServiceResult<PositionValidationResult>.Ok(result);
            }
        }

        result.Message = result.IsValid ? "Position assignment is valid." : string.Join(" ", result.Errors);
        return ServiceResult<PositionValidationResult>.Ok(result);
    }

    public async Task<ServiceResult<bool>> CanAssignHighPositionAsync(int userId, string clubType, string position)
    {
        var validation = await ValidatePositionAssignmentAsync(userId, clubType, position);
        return ServiceResult<bool>.Ok(validation.Success && validation.Data!.IsValid);
    }

    public async Task<ServiceResult<bool>> IsPositionAvailableAsync(string clubType, string position)
    {
        if (!ClubPositions.IsLeadershipPosition(position))
            return ServiceResult<bool>.Ok(true); // Member positions are always available

        var taken = await _context.ClubMemberships
            .AnyAsync(m => m.ClubType == clubType && m.Position == position && m.IsActive);

        return ServiceResult<bool>.Ok(!taken);
    }

    #endregion

    #region User Club Info

    public async Task<ServiceResult<UserClubInfoDto>> GetUserClubInfoAsync(int userId)
    {
        var user = await _context.Users
            .Include(u => u.ClubMemberships.Where(m => m.IsActive))
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return ServiceResult<UserClubInfoDto>.Fail("User not found.");

        var info = new UserClubInfoDto
        {
            UserId = user.Id,
            FullName = $"{user.FirstName} {user.LastName}",
            Email = user.Email,
            StudentId = user.StudentId,
            Department = user.Department,
            IsActive = user.IsActive,
            CurrentMemberships = user.ClubMemberships.Select(MapToMembershipDto).ToList()
        };

        // Check for high position
        var highPosition = user.ClubMemberships.FirstOrDefault(m => ClubPositions.IsLeadershipPosition(m.Position));
        info.HasHighPosition = highPosition != null;
        if (highPosition != null)
        {
            info.HighPositionClub = Clubs.GetDisplayName(highPosition.ClubType);
            info.HighPositionName = ClubPositions.GetDisplayName(highPosition.Position);
        }

        // Available clubs for membership
        var currentClubs = user.ClubMemberships.Select(m => m.ClubType).ToList();
        info.AvailableClubsForMembership = Clubs.AllClubs.Where(c => !currentClubs.Contains(c)).ToList();
        
        // Can take high position in any club?
        info.CanTakeHighPositionInAnyClub = !info.HasHighPosition;

        return ServiceResult<UserClubInfoDto>.Ok(info);
    }

    public async Task<ServiceResult<List<UserClubInfoDto>>> SearchUsersForClubAssignmentAsync(string searchTerm)
    {
        var query = _context.Users
            .Include(u => u.ClubMemberships.Where(m => m.IsActive))
            .Where(u => u.IsActive);

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.ToLower();
            query = query.Where(u =>
                u.FirstName.ToLower().Contains(term) ||
                u.LastName.ToLower().Contains(term) ||
                u.Email.ToLower().Contains(term) ||
                (u.StudentId != null && u.StudentId.ToLower().Contains(term)));
        }

        var users = await query.Take(50).ToListAsync();

        var result = users.Select(user =>
        {
            var info = new UserClubInfoDto
            {
                UserId = user.Id,
                FullName = $"{user.FirstName} {user.LastName}",
                Email = user.Email,
                StudentId = user.StudentId,
                Department = user.Department,
                IsActive = user.IsActive,
                CurrentMemberships = user.ClubMemberships.Select(MapToMembershipDto).ToList()
            };

            var highPosition = user.ClubMemberships.FirstOrDefault(m => ClubPositions.IsLeadershipPosition(m.Position));
            info.HasHighPosition = highPosition != null;
            if (highPosition != null)
            {
                info.HighPositionClub = Clubs.GetDisplayName(highPosition.ClubType);
                info.HighPositionName = ClubPositions.GetDisplayName(highPosition.Position);
            }

            var currentClubs = user.ClubMemberships.Select(m => m.ClubType).ToList();
            info.AvailableClubsForMembership = Clubs.AllClubs.Where(c => !currentClubs.Contains(c)).ToList();
            info.CanTakeHighPositionInAnyClub = !info.HasHighPosition;

            return info;
        }).ToList();

        return ServiceResult<List<UserClubInfoDto>>.Ok(result);
    }

    #endregion

    #region Position Holders

    public async Task<ServiceResult<List<PositionHolderDto>>> GetClubPositionHoldersAsync(string clubType)
    {
        if (!Clubs.IsValidClub(clubType))
            return ServiceResult<List<PositionHolderDto>>.Fail("Invalid club type.");

        var memberships = await _context.ClubMemberships
            .Include(m => m.User)
            .Where(m => m.ClubType == clubType && m.IsActive && m.User != null)
            .OrderBy(m => m.Position == ClubPositions.President ? 0 :
                         m.Position == ClubPositions.VicePresident ? 1 :
                         m.Position == ClubPositions.Secretary ? 2 :
                         m.Position == ClubPositions.Treasurer ? 3 : 4)
            .ToListAsync();

        var result = memberships
            .Select(m => MapToPositionHolder(m))
            .Where(p => p != null)
            .Cast<PositionHolderDto>()
            .ToList();
            
        _logger.LogInformation("GetClubPositionHoldersAsync: Found {Count} members for club {ClubType}", result.Count, clubType);
        
        return ServiceResult<List<PositionHolderDto>>.Ok(result);
    }

    public async Task<ServiceResult<List<HighPositionHolderDto>>> GetAllHighPositionHoldersAsync()
    {
        var highPositions = await _context.ClubMemberships
            .Include(m => m.User)
            .Where(m => m.IsActive && 
                   (m.Position == ClubPositions.President ||
                    m.Position == ClubPositions.VicePresident ||
                    m.Position == ClubPositions.Secretary ||
                    m.Position == ClubPositions.Treasurer))
            .ToListAsync();

        var result = highPositions.Select(m => new HighPositionHolderDto
        {
            UserId = m.UserId,
            FullName = $"{m.User?.FirstName} {m.User?.LastName}",
            Email = m.User?.Email ?? "",
            ClubType = m.ClubType,
            ClubName = Clubs.GetDisplayName(m.ClubType),
            Position = m.Position,
            PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
            CanHoldMoreHighPositions = false // By rule, they can't
        }).ToList();

        return ServiceResult<List<HighPositionHolderDto>>.Ok(result);
    }

    #endregion

    #region Data Fix

    public async Task<ServiceResult<DataFixResultDto>> FixDuplicateHighPositionsAsync(int adminId)
    {
        var result = new DataFixResultDto();
        var details = new List<DataFixDetailDto>();

        _logger.LogInformation("Starting data fix for duplicate high positions by admin {AdminId}", adminId);

        // Get all active club memberships with users
        var allMemberships = await _context.ClubMemberships
            .Include(m => m.User)
            .Where(m => m.IsActive)
            .ToListAsync();

        // FIX 1: Find duplicate high positions in the same club
        // For each club and each high position, there should be only one holder
        foreach (var clubType in Clubs.AllClubs)
        {
            foreach (var position in ClubPositions.LeadershipPositions)
            {
                var holdersInClub = allMemberships
                    .Where(m => m.ClubType == clubType && m.Position == position)
                    .OrderBy(m => m.JoinedAt)  // Keep the earliest one
                    .ToList();

                if (holdersInClub.Count > 1)
                {
                    // Keep the first one, demote the rest to Member
                    var toKeep = holdersInClub.First();
                    var toDemote = holdersInClub.Skip(1).ToList();

                    foreach (var membership in toDemote)
                    {
                        var userName = $"{membership.User?.FirstName} {membership.User?.LastName}";
                        var clubName = Clubs.GetDisplayName(clubType);
                        var oldPosition = ClubPositions.GetDisplayName(position);

                        membership.Position = ClubPositions.Member;
                        membership.PositionUpdatedAt = DateTime.UtcNow;

                        details.Add(new DataFixDetailDto
                        {
                            Type = "DuplicatePositionInClub",
                            Description = $"Multiple {oldPosition}s found in {clubName}. Demoted to Member.",
                            UserName = userName,
                            ClubName = clubName,
                            OldPosition = oldPosition,
                            NewPosition = "Member"
                        });

                        result.DuplicatePositionsFixed++;
                        _logger.LogInformation("Fixed duplicate: {User} demoted from {OldPos} to Member in {Club}",
                            userName, oldPosition, clubName);
                    }
                }
            }
        }

        // FIX 2: Find users with high positions in multiple clubs
        // Each user can only have ONE high position across ALL clubs
        var usersWithHighPositions = allMemberships
            .Where(m => ClubPositions.IsLeadershipPosition(m.Position))
            .GroupBy(m => m.UserId)
            .Where(g => g.Count() > 1)
            .ToList();

        foreach (var userGroup in usersWithHighPositions)
        {
            // Keep the highest hierarchy position first, then oldest if same rank.
            var memberships = userGroup
                .OrderBy(m => ClubPositions.GetHierarchyRank(m.Position))
                .ThenBy(m => m.JoinedAt)
                .ToList();
            var toKeep = memberships.First();
            var toDemote = memberships.Skip(1).ToList();

            foreach (var membership in toDemote)
            {
                var userName = $"{membership.User?.FirstName} {membership.User?.LastName}";
                var clubName = Clubs.GetDisplayName(membership.ClubType);
                var oldPosition = ClubPositions.GetDisplayName(membership.Position);

                membership.Position = ClubPositions.Member;
                membership.PositionUpdatedAt = DateTime.UtcNow;

                details.Add(new DataFixDetailDto
                {
                    Type = "MultipleHighPositionsAcrossClubs",
                    Description = $"User had high positions in multiple clubs. Kept {ClubPositions.GetDisplayName(toKeep.Position)} in {Clubs.GetDisplayName(toKeep.ClubType)}, demoted in {clubName}.",
                    UserName = userName,
                    ClubName = clubName,
                    OldPosition = oldPosition,
                    NewPosition = "Member"
                });

                result.UsersWithMultipleHighPositionsFixed++;
                _logger.LogInformation("Fixed multi-club high position: {User} demoted from {OldPos} to Member in {Club}",
                    userName, oldPosition, clubName);
            }
        }

        // Save all changes
        if (result.DuplicatePositionsFixed > 0 || result.UsersWithMultipleHighPositionsFixed > 0)
        {
            await _context.SaveChangesAsync();

            // Log activity
            await _activityLogRepo.CreateAsync(new ActivityLog
            {
                PerformedByUserId = adminId,
                PerformedByUserType = "Admin",
                Action = "DataFixDuplicatePositions",
                EntityType = "ClubMembership",
                Details = $"Fixed {result.DuplicatePositionsFixed} duplicate positions in clubs and {result.UsersWithMultipleHighPositionsFixed} users with multiple high positions"
            });
        }

        result.TotalIssuesFound = result.DuplicatePositionsFixed + result.UsersWithMultipleHighPositionsFixed;
        result.Details = details;
        result.Summary = result.TotalIssuesFound == 0
            ? "No issues found. All club positions are correctly assigned."
            : $"Fixed {result.TotalIssuesFound} issues: {result.DuplicatePositionsFixed} duplicate positions in clubs, {result.UsersWithMultipleHighPositionsFixed} users with multiple high positions across clubs.";

        _logger.LogInformation("Data fix complete. Total issues fixed: {Count}", result.TotalIssuesFound);

        return ServiceResult<DataFixResultDto>.Ok(result);
    }

    #endregion

    #region Helpers

    private static ClubMembershipDto MapToMembershipDto(ClubMembership m)
    {
        return new ClubMembershipDto
        {
            Id = m.Id,
            UserId = m.UserId,
            ClubType = m.ClubType,
            ClubDisplayName = Clubs.GetDisplayName(m.ClubType),
            Position = m.Position,
            PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
            JoinedAt = m.JoinedAt,
            PositionUpdatedAt = m.PositionUpdatedAt,
            IsActive = m.IsActive
        };
    }

    private static PositionHolderDto? MapToPositionHolder(ClubMembership? m)
    {
        if (m?.User == null) return null;

        return new PositionHolderDto
        {
            UserId = m.UserId,
            FullName = $"{m.User.FirstName} {m.User.LastName}",
            Email = m.User.Email,
            StudentId = m.User.StudentId,
            Department = m.User.Department,
            Position = m.Position,
            PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
            JoinedAt = m.JoinedAt,
            PositionUpdatedAt = m.PositionUpdatedAt
        };
    }

    #endregion
}
