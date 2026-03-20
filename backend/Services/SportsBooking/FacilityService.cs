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
            ImageUrl = dto.ImageUrl,
            Capacity = dto.Capacity,
            PricePerHour = dto.PricePerHour,
            MaintenanceStartTime = ParseTimeSpan(dto.MaintenanceStartTime),
            MaintenanceEndTime = ParseTimeSpan(dto.MaintenanceEndTime),
            OpeningTime = ParseTimeSpan(dto.OpeningTime) ?? TimeSpan.FromHours(8),
            ClosingTime = ParseTimeSpan(dto.ClosingTime) ?? TimeSpan.FromHours(22),
            MinBookingDuration = dto.MinBookingDuration,
            MaxBookingDuration = dto.MaxBookingDuration,
            AdvanceBookingDaysLimit = dto.AdvanceBookingDaysLimit,
            CancellationDeadlineHours = dto.CancellationDeadlineHours,
            Rules = dto.Rules,
            Amenities = dto.Amenities,
            ContactInfo = dto.ContactInfo,
            MaxConsecutiveBookingsPerDay = dto.MaxConsecutiveBookingsPerDay,
            RequiresApproval = dto.RequiresApproval,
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
        if (dto.ImageUrl != null) facility.ImageUrl = dto.ImageUrl;
        if (dto.Capacity.HasValue) facility.Capacity = dto.Capacity.Value;
        if (dto.PricePerHour.HasValue) facility.PricePerHour = dto.PricePerHour.Value;
        if (dto.MaintenanceStartTime != null) facility.MaintenanceStartTime = ParseTimeSpan(dto.MaintenanceStartTime);
        if (dto.MaintenanceEndTime != null) facility.MaintenanceEndTime = ParseTimeSpan(dto.MaintenanceEndTime);
        if (dto.OpeningTime != null) facility.OpeningTime = ParseTimeSpan(dto.OpeningTime) ?? facility.OpeningTime;
        if (dto.ClosingTime != null) facility.ClosingTime = ParseTimeSpan(dto.ClosingTime) ?? facility.ClosingTime;
        if (dto.MinBookingDuration.HasValue) facility.MinBookingDuration = dto.MinBookingDuration.Value;
        if (dto.MaxBookingDuration.HasValue) facility.MaxBookingDuration = dto.MaxBookingDuration.Value;
        if (dto.AdvanceBookingDaysLimit.HasValue) facility.AdvanceBookingDaysLimit = dto.AdvanceBookingDaysLimit.Value;
        if (dto.CancellationDeadlineHours.HasValue) facility.CancellationDeadlineHours = dto.CancellationDeadlineHours.Value;
        if (dto.Rules != null) facility.Rules = dto.Rules;
        if (dto.Amenities != null) facility.Amenities = dto.Amenities;
        if (dto.ContactInfo != null) facility.ContactInfo = dto.ContactInfo;
        if (dto.MaxConsecutiveBookingsPerDay.HasValue) facility.MaxConsecutiveBookingsPerDay = dto.MaxConsecutiveBookingsPerDay.Value;
        if (dto.RequiresApproval.HasValue) facility.RequiresApproval = dto.RequiresApproval.Value;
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
            ImageUrl = facility.ImageUrl,
            Capacity = facility.Capacity,
            PricePerHour = facility.PricePerHour,
            MaintenanceStartTime = facility.MaintenanceStartTime?.ToString(@"hh\:mm"),
            MaintenanceEndTime = facility.MaintenanceEndTime?.ToString(@"hh\:mm"),
            OpeningTime = facility.OpeningTime.ToString(@"hh\:mm"),
            ClosingTime = facility.ClosingTime.ToString(@"hh\:mm"),
            MinBookingDuration = facility.MinBookingDuration,
            MaxBookingDuration = facility.MaxBookingDuration,
            AdvanceBookingDaysLimit = facility.AdvanceBookingDaysLimit,
            CancellationDeadlineHours = facility.CancellationDeadlineHours,
            IsActive = facility.IsActive,
            Rules = facility.Rules,
            Amenities = facility.Amenities,
            ContactInfo = facility.ContactInfo,
            MaxConsecutiveBookingsPerDay = facility.MaxConsecutiveBookingsPerDay,
            RequiresApproval = facility.RequiresApproval
        };
    }

    private static TimeSpan? ParseTimeSpan(string? timeStr)
    {
        if (string.IsNullOrWhiteSpace(timeStr)) return null;
        return TimeSpan.TryParse(timeStr, out var result) ? result : null;
    }
}
