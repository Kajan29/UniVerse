using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.Admin;

public interface IStudyRoomTemplateService
{
    Task<StudyRoomTemplateResponseDto> GenerateTemplatesAsync(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> currentFurniture,
        int templateCount,
        CancellationToken cancellationToken = default);
}
