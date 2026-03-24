using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.HeroBuilder;

/// <summary>
/// DTO for saving a new hero layout or updating an existing one
/// </summary>
public class SaveHeroLayoutRequest
{
    /// <summary>
    /// Human-readable name for the layout
    /// </summary>
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// JSON string containing the complete layout configuration
    /// </summary>
    [Required]
    public string LayoutJson { get; set; } = "{}";
}

/// <summary>
/// DTO for hero layout response
/// </summary>
public class HeroLayoutResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string LayoutJson { get; set; } = "{}";
    public bool IsPublished { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int? CreatedByAdminId { get; set; }
    public string? CreatedByAdminName { get; set; }
    public string? ThumbnailUrl { get; set; }
    public int Version { get; set; }
}

/// <summary>
/// DTO for listing hero layouts with pagination
/// </summary>
public class HeroLayoutListResponse
{
    public List<HeroLayoutResponse> Layouts { get; set; } = new();
    public int Total { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)Total / PageSize);
}

/// <summary>
/// DTO for duplicating a layout
/// </summary>
public class DuplicateLayoutRequest
{
    /// <summary>
    /// Optional new name for the duplicated layout.
    /// If not provided, will use "Copy of [original name]"
    /// </summary>
    [MaxLength(200)]
    public string? Name { get; set; }
}

/// <summary>
/// Query parameters for listing layouts
/// </summary>
public class HeroLayoutQueryParams
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string? Search { get; set; }
    public bool? IsPublished { get; set; }
    public string SortBy { get; set; } = "UpdatedAt";
    public bool SortDescending { get; set; } = true;
}
