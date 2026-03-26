using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.SportsCity
{
    public class CreateSportsBookingDto
    {
        [Required]
        public int StudentId { get; set; }

        [Required]
        public int FacilityId { get; set; }

        [Required]
        public DateTime BookingDate { get; set; }

        [Required]
        [RegularExpression(@"^([0-1][0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Invalid time format. Use HH:mm")]
        public string StartTime { get; set; } = null!;

        [Required]
        [RegularExpression(@"^([0-1][0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Invalid time format. Use HH:mm")]
        public string EndTime { get; set; } = null!;

        [Required]
        [Range(1, 14, ErrorMessage = "PointsUsed must be at least 1 and match booking hours")]
        public int PointsUsed { get; set; }

        public List<int> ConnectedPlayerIds { get; set; } = new List<int>();

        [Required]
        public bool AgreeToTerms { get; set; }
    }
}
