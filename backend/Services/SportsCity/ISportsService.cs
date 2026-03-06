using UniVerse.Api.DTOs.SportsCity;

namespace UniVerse.Api.Services.SportsCity
{
    public interface ISportsService
    {
        Task<List<SportDTO>> GetAllSportsAsync();
        Task<SportDTO?> GetSportByIdAsync(int id);
        Task<SportDTO> CreateSportAsync(SportDTO dto);
        Task<SportDTO?> UpdateSportAsync(int id, SportDTO dto);
        Task<bool> DeleteSportAsync(int id);
    }
}
