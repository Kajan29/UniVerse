using System;

namespace UniVerse.Api.DTOs.SportsCity
{
    public class PendingBookingInviteDto
    {
        public int BookingId { get; set; }
        public int FacilityId { get; set; }
        public string FacilityName { get; set; } = null!;
        public string FacilityLocation { get; set; } = null!;
        public string SportType { get; set; } = null!;
        public int InvitedByStudentId { get; set; }
        public string InvitedByName { get; set; } = null!;
        public DateTime BookingDate { get; set; }
        public string StartTime { get; set; } = null!;
        public string EndTime { get; set; } = null!;
        public DateTime InviteExpiresAt { get; set; }
        public DateTime InviteSentAt { get; set; }
    }
}
