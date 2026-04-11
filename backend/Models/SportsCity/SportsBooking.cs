using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Models.SportsBooking;

namespace UniVerse.Api.Models.SportsCity
{
    [Table("SportsBookings")]
    public class SportsBooking
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public User Student { get; set; } = null!;

        [Required]
        public int FacilityId { get; set; }

        [ForeignKey("FacilityId")]
        public Facility Facility { get; set; } = null!;

        [Required]
        public DateTime BookingDate { get; set; }

        [Required]
        [StringLength(5)]
        public string StartTime { get; set; } = null!; // Format: "HH:mm"

        [Required]
        [StringLength(5)]
        public string EndTime { get; set; } = null!; // Format: "HH:mm"

        [Required]
        [Range(1, 10)]
        public int PointsUsed { get; set; }

        [Required]
        [StringLength(20)]
        public string Status { get; set; } = "Pending"; // Pending, Approved, Rejected

        [StringLength(500)]
        public string? RejectionReason { get; set; }

        public DateTime? InviteExpiresAt { get; set; }

        public int? RejectedBy { get; set; }

        [ForeignKey("RejectedBy")]
        public Admin? RejectedByAdmin { get; set; }

        public int? ApprovedBy { get; set; }

        [ForeignKey("ApprovedBy")]
        public Admin? ApprovedByAdmin { get; set; }

        public DateTime? ApprovedAt { get; set; }

        public DateTime? RejectedAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        // Navigation property for connected players
        public ICollection<BookingConnectedPlayer> ConnectedPlayers { get; set; } = new List<BookingConnectedPlayer>();
    }
}
