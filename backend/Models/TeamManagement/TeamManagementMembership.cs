namespace UniVerse.Api.Models.TeamManagement;

public class TeamManagementMembership
{
    public int Id { get; set; }
    public int TeamId { get; set; }
    public int UserId { get; set; }
    public string Role { get; set; } = TeamManagementRoles.Member;
    public bool IsActive { get; set; } = true;
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
}

public static class TeamManagementRoles
{
    public const string President = "President";
    public const string Secretary = "Secretary";
    public const string Captain = "Captain";
    public const string Member = "Member";
    public const string Coach = "Coach";
    public const string NormalStudent = "NormalStudent";

    public static bool IsTeamRole(string role)
    {
        return role == President || role == Secretary || role == Captain || role == Member || role == Coach;
    }
}
