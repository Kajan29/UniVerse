using UniVerse.Api.DTOs.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public interface IBookingService
{
    Task<BookingResponseDto> RequestBookingAsync(BookingRequestDto dto);
    Task<BookingResponseDto> UpdatePendingBookingAsync(int bookingId, UpdatePendingBookingDto dto);
    Task<BookingResponseDto> ApproveOrRejectAsync(BookingApprovalDto dto);
    Task<List<BookingResponseDto>> GetTeamBookingsAsync(int teamId, int actorUserId);
    Task<List<BookingResponseDto>> GetBookingsForUserAsync(int actorUserId);
    Task<List<BookingResponseDto>> GetPendingApprovalsAsync(int teamId, int actorUserId);
    Task<FacilityAvailabilityDto> GetFacilityAvailabilityAsync(int facilityId, DateTime date, int actorUserId, int? teamId);
    Task<List<FacilityOptionDto>> GetFacilityCatalogAsync(string? sportType);
    Task<List<FacilityOptionDto>> GetFacilitiesForCaptainAsync(int teamId, int actorUserId);
}
