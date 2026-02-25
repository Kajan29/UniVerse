using UniVerse.Api.DTOs.Club;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Club;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Club;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Club;

public class ClubService : IClubService
{
    private readonly ClubRepository _clubRepo;
    private readonly ActivityLogRepository _activityLogRepo;
    private static readonly HashSet<string> ValidPositions = new() { "member", "president", "vice_president", "secretary" };

    public ClubService(ClubRepository clubRepo, ActivityLogRepository activityLogRepo)
    {
        _clubRepo = clubRepo;
        _activityLogRepo = activityLogRepo;
    }

    public async Task<ServiceResult<List<ClubDto>>> GetAllClubsAsync()
    {
        var clubs = await _clubRepo.GetAllAsync();
        var dtos = clubs.Select(MapToDto).ToList();
        return ServiceResult<List<ClubDto>>.Ok(dtos);
    }

    public async Task<ServiceResult<ClubDto>> GetClubByIdAsync(int id)
    {
        var club = await _clubRepo.GetByIdAsync(id);
        if (club == null)
            return ServiceResult<ClubDto>.Fail("Club not found.");
        return ServiceResult<ClubDto>.Ok(MapToDto(club));
    }

    public async Task<ServiceResult<ClubDto>> CreateClubAsync(CreateClubDto dto, int adminId)
    {
        var existing = await _clubRepo.GetByNameAsync(dto.Name);
        if (existing != null)
            return ServiceResult<ClubDto>.Fail("A club with this name already exists.");

        var club = new Models.Club.Club
        {
            Name = dto.Name,
            Description = dto.Description
        };

        await _clubRepo.CreateAsync(club);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubCreated",
            EntityType = "Club",
            EntityId = club.Id,
            Details = $"Club '{club.Name}' created"
        });

        return ServiceResult<ClubDto>.Ok(MapToDto(club));
    }

    public async Task<ServiceResult<ClubDto>> UpdateClubAsync(int id, UpdateClubDto dto, int adminId)
    {
        var club = await _clubRepo.GetByIdAsync(id);
        if (club == null)
            return ServiceResult<ClubDto>.Fail("Club not found.");

        if (!string.IsNullOrEmpty(dto.Name)) club.Name = dto.Name;
        if (!string.IsNullOrEmpty(dto.Description)) club.Description = dto.Description;
        if (dto.IsActive.HasValue) club.IsActive = dto.IsActive.Value;

        await _clubRepo.UpdateAsync(club);
        return ServiceResult<ClubDto>.Ok(MapToDto(club));
    }

    public async Task<ServiceResult> DeleteClubAsync(int id, int adminId)
    {
        var club = await _clubRepo.GetByIdAsync(id);
        if (club == null)
            return ServiceResult.Fail("Club not found.");

        await _clubRepo.DeleteAsync(id);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubDeleted",
            EntityType = "Club",
            EntityId = id,
            Details = $"Club '{club.Name}' deleted"
        });

        return ServiceResult.Ok("Club deleted.");
    }

    public async Task<ServiceResult> AssignMemberAsync(AssignClubMemberDto dto, int adminId)
    {
        if (!ValidPositions.Contains(dto.Position))
            return ServiceResult.Fail($"Invalid position. Must be one of: {string.Join(", ", ValidPositions)}");

        var existing = await _clubRepo.GetMembershipAsync(dto.StudentId, dto.ClubId);
        if (existing != null)
            return ServiceResult.Fail("Student is already a member of this club.");

        var membership = new StudentClub
        {
            StudentId = dto.StudentId,
            ClubId = dto.ClubId,
            Position = dto.Position
        };

        await _clubRepo.AddMemberAsync(membership);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubMemberAssigned",
            EntityType = "StudentClub",
            EntityId = membership.Id,
            Details = $"Student {dto.StudentId} assigned to club {dto.ClubId} as {dto.Position}"
        });

        return ServiceResult.Ok("Member assigned to club.");
    }

    public async Task<ServiceResult> RemoveMemberAsync(int studentId, int clubId, int adminId)
    {
        var membership = await _clubRepo.GetMembershipAsync(studentId, clubId);
        if (membership == null)
            return ServiceResult.Fail("Student is not a member of this club.");

        await _clubRepo.RemoveMemberAsync(studentId, clubId);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubMemberRemoved",
            EntityType = "StudentClub",
            Details = $"Student {studentId} removed from club {clubId}"
        });

        return ServiceResult.Ok("Member removed from club.");
    }

    public async Task<ServiceResult> UpdatePositionAsync(UpdateClubPositionDto dto, int adminId)
    {
        if (!ValidPositions.Contains(dto.Position))
            return ServiceResult.Fail($"Invalid position. Must be one of: {string.Join(", ", ValidPositions)}");

        var membership = await _clubRepo.GetMembershipAsync(dto.StudentId, dto.ClubId);
        if (membership == null)
            return ServiceResult.Fail("Student is not a member of this club.");

        var oldPosition = membership.Position;
        membership.Position = dto.Position;
        await _clubRepo.UpdateMembershipAsync(membership);

        await _activityLogRepo.CreateAsync(new ActivityLog
        {
            PerformedByUserId = adminId,
            PerformedByUserType = "Admin",
            Action = "ClubPositionChanged",
            EntityType = "StudentClub",
            EntityId = membership.Id,
            Details = $"Student {dto.StudentId} position changed from {oldPosition} to {dto.Position} in club {dto.ClubId}"
        });

        return ServiceResult.Ok("Position updated.");
    }

    public async Task<ServiceResult<List<ClubMemberDto>>> GetClubMembersAsync(int clubId)
    {
        var members = await _clubRepo.GetClubMembersAsync(clubId);
        var dtos = members.Select(m => new ClubMemberDto
        {
            StudentId = m.StudentId,
            StudentName = $"{m.Student.FirstName} {m.Student.LastName}",
            StudentEmail = m.Student.Email,
            Position = m.Position,
            JoinedAt = m.JoinedAt
        }).ToList();

        return ServiceResult<List<ClubMemberDto>>.Ok(dtos);
    }

    private static ClubDto MapToDto(Models.Club.Club club)
    {
        return new ClubDto
        {
            Id = club.Id,
            Name = club.Name,
            Description = club.Description,
            IsActive = club.IsActive,
            CreatedAt = club.CreatedAt,
            MemberCount = club.StudentClubs?.Count ?? 0,
            Members = club.StudentClubs?.Select(sc => new ClubMemberDto
            {
                StudentId = sc.StudentId,
                StudentName = sc.Student != null ? $"{sc.Student.FirstName} {sc.Student.LastName}" : "",
                StudentEmail = sc.Student?.Email ?? "",
                Position = sc.Position,
                JoinedAt = sc.JoinedAt
            }).ToList() ?? new()
        };
    }
}
