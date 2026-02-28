using UniVerse.Api.DTOs.SportsCity;

namespace UniVerse.Api.Services.SportsCity
{
    public interface IPlayerService
    {
        Task<List<PlayerDTO>> GetAllPlayersAsync(int? year = null);
        Task<PlayerDTO?> GetPlayerByIdAsync(int id);
        Task<PlayerDTO> CreatePlayerAsync(PlayerDTO dto);
        Task<PlayerDTO?> UpdatePlayerAsync(int id, PlayerDTO dto);
        Task<bool> DeletePlayerAsync(int id);
        Task<bool> ApprovePlayerAsync(int playerId); // Approve a player
        Task<bool> UpdatePlayerPointsAsync(int playerId, int points); // Update points
        Task<List<PlayerDTO>> GetLastYearPlayersAsync();
    }
}
