using System.ComponentModel.DataAnnotations;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public class AiPosterDesign
{
    public int Id { get; set; }

    [Required]
    public string DesignJson { get; set; } = "{}";

    [Required]
    [MaxLength(500)]
    public string Prompt { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    public string Template { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Style { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? ImageUrl { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public int? CreatedByUserId { get; set; }
    public User? CreatedByUser { get; set; }

    public int? CreatedByAdminId { get; set; }
    public Admin? CreatedByAdmin { get; set; }

    public bool IsPublished { get; set; } = false;
    public int? SlotIndex { get; set; }

    /// <summary>Route path the poster links to on the home page (e.g. /events, /sports, /gallery).</summary>
    [MaxLength(50)]
    public string? ConnectPage { get; set; }
}
