using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models.SportsCity
{
    [Table("StudentMonthlyPoints")]
    public class StudentMonthlyPoints
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public User Student { get; set; } = null!;

        [Required]
        public int Year { get; set; }

        [Required]
        [Range(1, 12)]
        public int Month { get; set; }

        [Required]
        [Range(0, 10)]
        public int TotalPoints { get; set; } = 10;

        [Required]
        [Range(0, 10)]
        public int PointsUsed { get; set; } = 0;

        [NotMapped]
        public int RemainingPoints => TotalPoints - PointsUsed;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
