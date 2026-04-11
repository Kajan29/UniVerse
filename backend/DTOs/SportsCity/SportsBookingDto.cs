using System;
using System.Collections.Generic;

namespace UniVerse.Api.DTOs.SportsCity
{
    public class SportsBookingDto
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string StudentName { get; set; } = null!;
        public string StudentEmail { get; set; } = null!;
        public int FacilityId { get; set; }
        public string FacilityName { get; set; } = null!;
        public string FacilityLocation { get; set; } = null!;
        public string SportType { get; set; } = null!;
        public DateTime BookingDate { get; set; }
        public string StartTime { get; set; } = null!;
        public string EndTime { get; set; } = null!;
        public int PointsUsed { get; set; }
        public string Status { get; set; } = null!;
        public string? RejectionReason { get; set; }
        public DateTime? InviteExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<ConnectedPlayerDto> ConnectedPlayers { get; set; } = new List<ConnectedPlayerDto>();
    }

    public class TodayBookingDto
    {
        public int Id { get; set; }
        public string StudentName { get; set; } = null!;
        public string FacilityName { get; set; } = null!;
        public string TimeSlot { get; set; } = null!;
        public string Status { get; set; } = null!;
    }
}
