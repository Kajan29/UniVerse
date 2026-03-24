using UniVerse.Api.DTOs.HeroBuilder;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.HeroBuilder;

/// <summary>
/// Service interface for Hero Layout operations
/// </summary>
public interface IHeroLayoutService
{
    /// <summary>
    /// Create a new hero layout
    /// </summary>
    Task<HeroLayoutResponse> CreateLayoutAsync(SaveHeroLayoutRequest request, int? adminId);

    /// <summary>
    /// Update an existing hero layout
    /// </summary>
    Task<HeroLayoutResponse> UpdateLayoutAsync(int id, SaveHeroLayoutRequest request, int? adminId);

    /// <summary>
    /// Get a hero layout by ID
    /// </summary>
    Task<HeroLayoutResponse?> GetLayoutByIdAsync(int id);

    /// <summary>
    /// Get all layouts with pagination and filtering
    /// </summary>
    Task<HeroLayoutListResponse> GetAllLayoutsAsync(HeroLayoutQueryParams queryParams);

    /// <summary>
    /// Delete a hero layout (soft delete)
    /// </summary>
    Task<bool> DeleteLayoutAsync(int id);

    /// <summary>
    /// Permanently delete a hero layout
    /// </summary>
    Task<bool> HardDeleteLayoutAsync(int id);

    /// <summary>
    /// Duplicate an existing layout
    /// </summary>
    Task<HeroLayoutResponse?> DuplicateLayoutAsync(int id, DuplicateLayoutRequest? request, int? adminId);

    /// <summary>
    /// Publish a layout (make it active)
    /// </summary>
    Task<bool> PublishLayoutAsync(int id);

    /// <summary>
    /// Unpublish a layout
    /// </summary>
    Task<bool> UnpublishLayoutAsync(int id);

    /// <summary>
    /// Get the currently published/active layout
    /// </summary>
    Task<HeroLayoutResponse?> GetActiveLayoutAsync();
}
