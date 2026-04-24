using UniVerse.Api.DTOs.HeroBuilder;

namespace UniVerse.Api.Services.HeroBuilder;

/// <summary>
/// Service interface for Hero Layout operations
/// </summary>
public interface IHeroLayoutService
{
    /// <summary>
    /// Create a new hero layout
    /// </summary>
    Task<HeroLayoutResponse> CreateLayoutAsync(SaveHeroLayoutRequest request, int actorId, string actorType);

    /// <summary>
    /// Update an existing hero layout
    /// </summary>
    Task<HeroLayoutResponse> UpdateLayoutAsync(int id, SaveHeroLayoutRequest request, int actorId, string actorType);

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
    Task<HeroLayoutResponse?> DuplicateLayoutAsync(int id, DuplicateLayoutRequest? request, int actorId, string actorType);

    /// <summary>
    /// Submit a layout for admin approval and publishing.
    /// </summary>
    Task<HeroLayoutResponse?> SubmitLayoutForApprovalAsync(int id, int actorId);

    /// <summary>
    /// Approve a submitted layout and optionally publish it immediately.
    /// </summary>
    Task<HeroLayoutResponse?> ApproveLayoutAsync(int id, ReviewHeroLayoutRequest request, int adminId);

    /// <summary>
    /// Reject a submitted layout.
    /// </summary>
    Task<HeroLayoutResponse?> RejectLayoutAsync(int id, ReviewHeroLayoutRequest request, int adminId);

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

    /// <summary>
    /// Get hero notifications relevant to the current actor.
    /// </summary>
    Task<HeroNotificationListResponse> GetNotificationsAsync(int actorId, string actorType);
}
