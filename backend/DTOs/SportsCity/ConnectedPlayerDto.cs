using System;

namespace UniVerse.Api.DTOs.SportsCity
{
    public class ConnectedPlayerDto
    {
        public int PlayerId { get; set; }
        public string Name { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string StudentId { get; set; } = null!;
        public int AvailablePoints { get; set; }
        public string InviteStatus { get; set; } = "Pending";
        public DateTime? InviteExpiresAt { get; set; }
        public DateTime? RespondedAt { get; set; }
    }
}
