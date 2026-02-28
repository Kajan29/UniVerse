using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Admin;

public interface IClubManagementService
{
    // Club Operations
    Task<ServiceResult<List<ClubDto>>> GetAllClubsAsync();
    Task<ServiceResult<ClubDto>> GetClubByIdAsync(int clubId);
    Task<ServiceResult<ClubSummaryDto>> GetClubSummaryAsync(string clubType);
    Task<ServiceResult<List<ClubSummaryDto>>> GetAllClubSummariesAsync();
    
    // Position Assignment
    Task<ServiceResult<ClubMembershipDto>> AssignPositionAsync(AssignClubPositionDto dto, int adminId);
    Task<ServiceResult<ClubMembershipDto>> UpdatePositionAsync(int membershipId, string newPosition, bool replaceExisting, int adminId);
    Task<ServiceResult> RemoveMembershipAsync(int membershipId, int adminId);
    
    // Validation
    Task<ServiceResult<PositionValidationResult>> ValidatePositionAssignmentAsync(int userId, string clubType, string position);
    Task<ServiceResult<bool>> CanAssignHighPositionAsync(int userId, string clubType, string position);
    Task<ServiceResult<bool>> IsPositionAvailableAsync(string clubType, string position);
    
    // User Club Info
    Task<ServiceResult<UserClubInfoDto>> GetUserClubInfoAsync(int userId);
    Task<ServiceResult<List<UserClubInfoDto>>> SearchUsersForClubAssignmentAsync(string searchTerm);
    
    // Position holders
    Task<ServiceResult<List<PositionHolderDto>>> GetClubPositionHoldersAsync(string clubType);
    Task<ServiceResult<List<HighPositionHolderDto>>> GetAllHighPositionHoldersAsync();
    
    // Data Fix
    Task<ServiceResult<DataFixResultDto>> FixDuplicateHighPositionsAsync(int adminId);
}
