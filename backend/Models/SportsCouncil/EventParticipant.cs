using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniVerse.Api.Models.SportsCouncil;

[Table("eventparticipants")]
public class EventParticipant
{
    public int Id { get; set; }

    [Required]
    public int EventId { get; set; }

    [Required]
    public int UserId { get; set; }
}
