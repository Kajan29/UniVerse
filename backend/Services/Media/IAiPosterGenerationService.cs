using UniVerse.Api.DTOs.Media;

namespace UniVerse.Api.Services.Media;

public interface IAiPosterGenerationService
{
    PosterTemplateMetadata? GetTemplateById(int? templateId);
    Task<GeneratePosterResponse> GeneratePosterAsync(GeneratePosterRequest request, CancellationToken cancellationToken = default);
}
