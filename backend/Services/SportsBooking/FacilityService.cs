using UniVerse.Api.DTOs.SportsBooking;
using UniVerse.Api.Models.SportsBooking;
using UniVerse.Api.Repositories.SportsBooking;

namespace UniVerse.Api.Services.SportsBooking;

public interface IFacilityService
{
    Task<List<FacilityDto>> GetAllFacilitiesAsync(bool includeInactive = false);
    Task<FacilityDto?> GetFacilityByIdAsync(int id);
    Task<FacilityDto> CreateFacilityAsync(CreateFacilityDto dto);
    Task<FacilityDto?> UpdateFacilityAsync(int id, UpdateFacilityDto dto);
    Task<bool> DeleteFacilityAsync(int id);
    Task<List<FacilityDto>> GetFacilitiesBySportTypeAsync(string sportType);
}

public class FacilityService : IFacilityService
{
    private readonly FacilityRepository _facilityRepo;

    public FacilityService(FacilityRepository facilityRepo)
    {
        _facilityRepo = facilityRepo;
    }

    public async Task<List<FacilityDto>> GetAllFacilitiesAsync(bool includeInactive = false)
    {
        var facilities = await _facilityRepo.GetAllAsync(includeInactive);
        return facilities.Select(MapToDto).ToList();
    }

    public async Task<FacilityDto?> GetFacilityByIdAsync(int id)
    {
        var facility = await _facilityRepo.GetByIdAsync(id);
        return facility == null ? null : MapToDto(facility);
    }

    public async Task<FacilityDto> CreateFacilityAsync(CreateFacilityDto dto)
    {
        var facility = new Facility
        {
            Name = dto.Name,
            SportType = dto.SportType,
            Location = dto.Location,
            Description = dto.Description,
            MaxPlayers = dto.MaxPlayers,
            MaxBookingHours = dto.MaxBookingHours,
            AdvanceDaysLimit = dto.AdvanceDaysLimit,
            MaintenanceStartTime = ParseTimeSpan(dto.MaintenanceStartTime),
            MaintenanceEndTime = ParseTimeSpan(dto.MaintenanceEndTime),
            Rules = dto.Rules,
            PricePerHour = dto.PricePerHour,
            IsActive = true
        };

        var created = await _facilityRepo.CreateAsync(facility);
        return MapToDto(created);
    }

    public async Task<FacilityDto?> UpdateFacilityAsync(int id, UpdateFacilityDto dto)
    {
        var facility = await _facilityRepo.GetByIdAsync(id);
        if (facility == null) return null;

        if (dto.Name != null) facility.Name = dto.Name;
        if (dto.SportType != null) facility.SportType = dto.SportType;
        if (dto.Location != null) facility.Location = dto.Location;
        if (dto.Description != null) facility.Description = dto.Description;
        if (dto.MaxPlayers.HasValue) facility.MaxPlayers = dto.MaxPlayers.Value;
        if (dto.MaxBookingHours.HasValue) facility.MaxBookingHours = dto.MaxBookingHours.Value;
        if (dto.AdvanceDaysLimit.HasValue) facility.AdvanceDaysLimit = dto.AdvanceDaysLimit.Value;
        if (dto.MaintenanceStartTime != null) facility.MaintenanceStartTime = ParseTimeSpan(dto.MaintenanceStartTime);
        if (dto.MaintenanceEndTime != null) facility.MaintenanceEndTime = ParseTimeSpan(dto.MaintenanceEndTime);
        if (dto.Rules != null) facility.Rules = dto.Rules;
        if (dto.PricePerHour.HasValue) facility.PricePerHour = dto.PricePerHour.Value;
        if (dto.IsActive.HasValue) facility.IsActive = dto.IsActive.Value;

        var updated = await _facilityRepo.UpdateAsync(facility);
        return MapToDto(updated);
    }

    public async Task<bool> DeleteFacilityAsync(int id)
    {
        return await _facilityRepo.DeleteAsync(id);
    }

    public async Task<List<FacilityDto>> GetFacilitiesBySportTypeAsync(string sportType)
    {
        var facilities = await _facilityRepo.GetBySportTypeAsync(sportType);
        return facilities.Select(MapToDto).ToList();
    }

    private static FacilityDto MapToDto(Facility facility)
    {
        return new FacilityDto
        {
            Id = facility.Id,
            Name = facility.Name,
            SportType = facility.SportType,
            Location = facility.Location,
            Description = facility.Description,
            MaxPlayers = facility.MaxPlayers,
            MaxBookingHours = facility.MaxBookingHours,
            AdvanceDaysLimit = facility.AdvanceDaysLimit,
            MaintenanceStartTime = facility.MaintenanceStartTime?.ToString(@"hh\:mm"),
            MaintenanceEndTime = facility.MaintenanceEndTime?.ToString(@"hh\:mm"),
            IsActive = facility.IsActive,
            Rules = facility.Rules,
            PricePerHour = facility.PricePerHour
        };
    }

    private static TimeSpan? ParseTimeSpan(string? timeStr)
    {
        if (string.IsNullOrWhiteSpace(timeStr)) return null;
        return TimeSpan.TryParse(timeStr, out var result) ? result : null;
    }
}
