using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IAnnouncementService
{
    Task<AnnouncementResponseDto> CreateAsync(CreateAnnouncementDto dto);
    Task<List<AnnouncementResponseDto>> GetTeamAnnouncementsAsync(int teamId, int actorUserId);
}
