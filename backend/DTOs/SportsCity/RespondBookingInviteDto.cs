using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.SportsCity
{
    public class RespondBookingInviteDto
    {
        [Required]
        public int BookingId { get; set; }

        [Required]
        [RegularExpression("^(Accept|Reject)$", ErrorMessage = "Response must be Accept or Reject")]
        public string Response { get; set; } = null!;
    }
}
