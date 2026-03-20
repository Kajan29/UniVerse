using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models.SportsCity
{
    /// <summary>
    /// Tracks monthly points for each student per sport type.
    /// </summary>
    [Table("StudentSportPoints")]
    public class StudentSportPoints
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public User Student { get; set; } = null!;

        [Required]
        [StringLength(50)]
        public string SportType { get; set; } = null!;

        /// <summary>
        /// Total points allocated for this sport type per month (default: 10).
        /// </summary>
        [Required]
        [Range(0, 100)]
        public int MonthlyPoints { get; set; } = 10;

        /// <summary>
        /// Points used so far in this month for this sport type.
        /// </summary>
        [Required]
        [Range(0, 100)]
        public int UsedPoints { get; set; } = 0;

        /// <summary>
        /// Remaining points (calculated property)
        /// </summary>
        [NotMapped]
        public int RemainingPoints => MonthlyPoints - UsedPoints;

        [Required]
        public int Year { get; set; }

        [Required]
        [Range(1, 12)]
        public int Month { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
