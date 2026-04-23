namespace UniVerse.Api.DTOs.TeamManagement;

public class CreateTeamDto
{
    public int ActorUserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public int CaptainUserId { get; set; }
    public int CoachUserId { get; set; }
}

public class AssignTeamRoleDto
{
    public int ActorUserId { get; set; }
    public int UserId { get; set; }
}

public class AddMemberDto
{
    public int ActorUserId { get; set; }
    public int UserId { get; set; }
}

public class TeamResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SportType { get; set; } = string.Empty;
    public int? CaptainUserId { get; set; }
    public int? CoachUserId { get; set; }
    public string? CaptainName { get; set; }
    public string? CoachName { get; set; }
    public int MemberCount { get; set; }
}

public class TeamMemberResponseDto
{
    public int UserId { get; set; }
    public int TeamId { get; set; }
    public string TeamName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? StudentNumber { get; set; }
    public string? Phone { get; set; }
    public string Role { get; set; } = string.Empty;
    public int Points { get; set; }
}
