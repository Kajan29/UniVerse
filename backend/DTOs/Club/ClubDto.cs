using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Club;

public class ClubDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public int MemberCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<ClubMemberDto> Members { get; set; } = new();
}

public class CreateClubDto
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string Description { get; set; } = string.Empty;
}

public class UpdateClubDto
{
    [StringLength(100)]
    public string? Name { get; set; }

    [StringLength(500)]
    public string? Description { get; set; }

    public bool? IsActive { get; set; }
}

public class ClubMemberDto
{
    public int StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentEmail { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
    public DateTime JoinedAt { get; set; }
}

public class AssignClubMemberDto
{
    [Required]
    public int StudentId { get; set; }

    [Required]
    public int ClubId { get; set; }

    /// <summary>member | president | vice_president | secretary</summary>
    public string Position { get; set; } = "member";
}

public class UpdateClubPositionDto
{
    [Required]
    public int StudentId { get; set; }

    [Required]
    public int ClubId { get; set; }

    [Required]
    public string Position { get; set; } = string.Empty;
}
