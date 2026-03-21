using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniVerse.Api.Models.SportsCouncil;

[Table("teammembers")]
public class TeamMember
{
    public int Id { get; set; }

    [Required]
    public int TeamId { get; set; }

    [Required]
    public int UserId { get; set; }
}
