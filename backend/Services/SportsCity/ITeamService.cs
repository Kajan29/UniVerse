using UniVerse.Api.DTOs.SportsCity;

namespace UniVerse.Api.Services.SportsCity
{
    public interface ITeamService
    {
        Task<List<TeamDTO>> GetAllTeamsAsync();
        Task<TeamDTO?> GetTeamByIdAsync(int id);
        Task<TeamDTO> CreateTeamAsync(TeamDTO dto);
        Task<TeamDTO?> UpdateTeamAsync(int id, TeamDTO dto);
        Task<bool> DeleteTeamAsync(int id);
        Task<bool> ApproveTeamAsync(int teamId);
    }
}
