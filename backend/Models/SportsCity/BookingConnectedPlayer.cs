using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models.SportsCity
{
    [Table("BookingConnectedPlayers")]
    public class BookingConnectedPlayer
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int BookingId { get; set; }

        [ForeignKey("BookingId")]
        public SportsBooking Booking { get; set; } = null!;

        [Required]
        public int PlayerId { get; set; }

        [ForeignKey("PlayerId")]
        public User Player { get; set; } = null!;

        [Required]
        [StringLength(20)]
        public string InviteStatus { get; set; } = "Pending"; // Pending, Accepted, Rejected, Expired

        public DateTime InviteSentAt { get; set; } = DateTime.UtcNow;

        public DateTime? InviteExpiresAt { get; set; }

        public DateTime? RespondedAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
