using System.ComponentModel.DataAnnotations;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Models;

public static class HeroApprovalStatuses
{
    public const string Draft = "Draft";
    public const string PendingApproval = "PendingApproval";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    public static readonly string[] All = { Draft, PendingApproval, Approved, Rejected };
}

/// <summary>
/// Hero Layout entity for storing customizable hero image configurations.
/// The layout JSON contains all canvas elements, positions, styles, and settings.
/// </summary>
public class HeroLayout
{
    public int Id { get; set; }

    /// <summary>
    /// Human-readable name for the layout
    /// </summary>
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// JSON string containing the complete layout configuration.
    /// Includes elements array, canvas dimensions, background settings, etc.
    /// </summary>
    [Required]
    public string LayoutJson { get; set; } = "{}";

    /// <summary>
    /// Whether this layout is currently published/active for display
    /// </summary>
    public bool IsPublished { get; set; } = false;

    /// <summary>
    /// Whether this layout is soft-deleted
    /// </summary>
    public bool IsDeleted { get; set; } = false;

    /// <summary>
    /// Timestamp when the layout was created
    /// </summary>
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Timestamp when the layout was last updated
    /// </summary>
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Admin who created this layout (nullable for system-generated)
    /// </summary>
    public int? CreatedByAdminId { get; set; }
    public Admin? CreatedByAdmin { get; set; }

    /// <summary>
    /// Media Club user who created this layout
    /// </summary>
    public int? CreatedByUserId { get; set; }
    public User? CreatedByUser { get; set; }

    /// <summary>
    /// Admin who last updated this layout
    /// </summary>
    public int? UpdatedByAdminId { get; set; }
    public Admin? UpdatedByAdmin { get; set; }

    /// <summary>
    /// Media Club user who last updated this layout
    /// </summary>
    public int? UpdatedByUserId { get; set; }
    public User? UpdatedByUser { get; set; }

    /// <summary>
    /// Current approval state for the layout publishing workflow
    /// </summary>
    [Required]
    [MaxLength(30)]
    public string ApprovalStatus { get; set; } = HeroApprovalStatuses.Draft;

    /// <summary>
    /// When the layout was submitted to admins for approval
    /// </summary>
    public DateTime? SubmittedAtUtc { get; set; }

    /// <summary>
    /// When the layout was last reviewed by an admin
    /// </summary>
    public DateTime? ReviewedAtUtc { get; set; }

    /// <summary>
    /// Admin who reviewed the approval request
    /// </summary>
    public int? ReviewedByAdminId { get; set; }
    public Admin? ReviewedByAdmin { get; set; }

    /// <summary>
    /// Optional admin notes when approving or rejecting a layout
    /// </summary>
    [MaxLength(1000)]
    public string? ReviewNotes { get; set; }

    /// <summary>
    /// Optional thumbnail URL for preview in layout list
    /// </summary>
    [MaxLength(1000)]
    public string? ThumbnailUrl { get; set; }

    /// <summary>
    /// Version number for optimistic concurrency
    /// </summary>
    public int Version { get; set; } = 1;
}
