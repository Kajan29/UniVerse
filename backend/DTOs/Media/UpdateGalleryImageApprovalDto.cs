using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Media;

public class UpdateGalleryImageApprovalDto
{
    [Required]
    public bool IsApproved { get; set; }
}
