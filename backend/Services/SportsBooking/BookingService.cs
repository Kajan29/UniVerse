using UniVerse.Api.DTOs.SportsBooking;
using UniVerse.Api.Models.SportsBooking;
using UniVerse.Api.Repositories.SportsBooking;

namespace UniVerse.Api.Services.SportsBooking;

public interface IBookingService
{
    Task<(bool Success, string Message, BookingDto? Booking)> CreateBookingAsync(int studentId, CreateBookingDto dto);
    Task<List<BookingDto>> GetStudentBookingsAsync(int studentId);
    Task<List<BookingDto>> GetUpcomingBookingsAsync(int studentId);
    Task<BookingDto?> GetBookingByIdAsync(int id);
    Task<(bool Success, string Message)> CancelBookingAsync(int bookingId, int studentId, CancelBookingDto dto);
    Task<List<AvailableSlotDto>> GetAvailableSlotsAsync(int facilityId, DateTime date);
    Task<List<BookingDto>> GetAllBookingsAsync();
    Task<List<BookingDto>> GetPendingBookingsAsync();
    Task<(bool Success, string Message)> ApproveBookingAsync(int bookingId, int adminId, ApproveBookingDto dto);
}

public class BookingService : IBookingService
{
    private readonly BookingRepository _bookingRepo;
    private readonly FacilityRepository _facilityRepo;

    public BookingService(BookingRepository bookingRepo, FacilityRepository facilityRepo)
    {
        _bookingRepo = bookingRepo;
        _facilityRepo = facilityRepo;
    }

    public async Task<(bool Success, string Message, BookingDto? Booking)> CreateBookingAsync(int studentId, CreateBookingDto dto)
    {
        // Step 1: Validate facility exists
        var facility = await _facilityRepo.GetByIdAsync(dto.FacilityId);
        if (facility == null)
            return (false, "Invalid facility selected", null);

        if (!facility.IsActive)
            return (false, "This facility is currently unavailable", null);

        // Step 2: Parse and validate times
        if (!TimeSpan.TryParse(dto.StartTime, out var startTime) || 
            !TimeSpan.TryParse(dto.EndTime, out var endTime))
            return (false, "Invalid time format", null);

        if (startTime >= endTime)
            return (false, "End time must be after start time", null);

        var duration = endTime - startTime;

        // Step 3: Validate booking duration
        if (duration.TotalHours > facility.MaxBookingDuration)
            return (false, $"Booking duration cannot exceed {facility.MaxBookingDuration} hours", null);

        // Step 4: Validate number of players
        if (dto.NumberOfPlayers > facility.Capacity)
            return (false, $"Maximum {facility.Capacity} players allowed", null);

        if (dto.NumberOfPlayers <= 0)
            return (false, "At least 1 player required", null);

        // Step 5: Check if booking date is in the past
        var now = DateTime.UtcNow;
        if (dto.BookingDate.Date < now.Date)
            return (false, "Cannot book for past dates", null);

        // Check if booking time is in the past (for today)
        if (dto.BookingDate.Date == now.Date && startTime < now.TimeOfDay)
            return (false, "Cannot book for past time", null);

        // Step 6: Check advance booking limit
        var daysDifference = (dto.BookingDate.Date - now.Date).Days;
        if (daysDifference > facility.AdvanceBookingDaysLimit)
            return (false, $"Cannot book more than {facility.AdvanceBookingDaysLimit} days in advance", null);

        // Step 7: Check maintenance hours
        if (facility.MaintenanceStartTime.HasValue && facility.MaintenanceEndTime.HasValue)
        {
            var mainStart = facility.MaintenanceStartTime.Value;
            var mainEnd = facility.MaintenanceEndTime.Value;

            if (startTime < mainEnd && endTime > mainStart)
                return (false, $"Facility is under maintenance from {mainStart:hh\\:mm} to {mainEnd:hh\\:mm}", null);
        }

        // Step 8: Check if student already has a booking for this day
        var alreadyBooked = await _bookingRepo.HasActiveBookingForDateAsync(studentId, dto.BookingDate);
        if (alreadyBooked)
            return (false, "You already have a booking for this day", null);

        // Step 9: Check for time conflicts
        var hasConflict = await _bookingRepo.HasTimeConflictAsync(
            dto.FacilityId, dto.BookingDate, startTime, endTime);

        if (hasConflict)
            return (false, "Time slot already booked", null);

        // Step 10: Calculate total amount
        var totalAmount = (decimal)duration.TotalHours * facility.PricePerHour;

        // Step 11: Create booking
        var booking = new Booking
        {
            StudentId = studentId,
            FacilityId = dto.FacilityId,
            BookingDate = dto.BookingDate,
            StartTime = startTime,
            EndTime = endTime,
            NumberOfPlayers = dto.NumberOfPlayers,
            Purpose = dto.Purpose,
            Status = "Pending", // Changed from "Confirmed" to "Pending" for admin approval
            TotalAmount = totalAmount
        };

        var created = await _bookingRepo.CreateAsync(booking);
        var bookingDto = await MapToDto(created);

        return (true, "Booking created successfully. Waiting for admin approval.", bookingDto);
    }

    public async Task<List<BookingDto>> GetStudentBookingsAsync(int studentId)
    {
        var bookings = await _bookingRepo.GetByStudentIdAsync(studentId);
        var result = await Task.WhenAll(bookings.Select(MapToDto));
        return result.ToList();
    }

    public async Task<List<BookingDto>> GetUpcomingBookingsAsync(int studentId)
    {
        var bookings = await _bookingRepo.GetUpcomingBookingsAsync(studentId);
        var result = await Task.WhenAll(bookings.Select(MapToDto));
        return result.ToList();
    }

    public async Task<BookingDto?> GetBookingByIdAsync(int id)
    {
        var booking = await _bookingRepo.GetByIdAsync(id);
        return booking == null ? null : await MapToDto(booking);
    }

    public async Task<(bool Success, string Message)> CancelBookingAsync(int bookingId, int studentId, CancelBookingDto dto)
    {
        var booking = await _bookingRepo.GetByIdAsync(bookingId);
        
        if (booking == null)
            return (false, "Booking not found");

        if (booking.StudentId != studentId)
            return (false, "Unauthorized to cancel this booking");

        if (booking.Status == "Cancelled")
            return (false, "Booking already cancelled");

        if (booking.Status == "Completed")
            return (false, "Cannot cancel completed booking");

        // Check if booking is in the past
        var now = DateTime.UtcNow;
        if (booking.BookingDate.Date < now.Date || 
            (booking.BookingDate.Date == now.Date && booking.StartTime < now.TimeOfDay))
            return (false, "Cannot cancel past bookings");

        booking.Status = "Cancelled";
        booking.CancellationReason = dto.Reason;
        booking.CancelledAt = DateTime.UtcNow;

        await _bookingRepo.UpdateAsync(booking);

        return (true, "Booking cancelled successfully");
    }

    public async Task<List<AvailableSlotDto>> GetAvailableSlotsAsync(int facilityId, DateTime date)
    {
        var facility = await _facilityRepo.GetByIdAsync(facilityId);
        if (facility == null) return new List<AvailableSlotDto>();

        // Get all bookings for this facility on this date
        var bookings = await _bookingRepo.GetByFacilityIdAsync(facilityId, date);

        // Generate time slots (e.g., 6 AM to 10 PM)
        var slots = new List<AvailableSlotDto>();
        var startHour = 6;
        var endHour = 22;

        for (int hour = startHour; hour < endHour; hour++)
        {
            var slotStart = new TimeSpan(hour, 0, 0);
            var slotEnd = new TimeSpan(hour + 1, 0, 0);

            // Check if slot conflicts with any booking
            var isAvailable = !bookings.Any(b => 
                slotStart < b.EndTime && slotEnd > b.StartTime);

            // Check maintenance hours
            if (facility.MaintenanceStartTime.HasValue && facility.MaintenanceEndTime.HasValue)
            {
                var mainStart = facility.MaintenanceStartTime.Value;
                var mainEnd = facility.MaintenanceEndTime.Value;
                
                if (slotStart < mainEnd && slotEnd > mainStart)
                    isAvailable = false;
            }

            slots.Add(new AvailableSlotDto
            {
                StartTime = slotStart.ToString(@"hh\:mm"),
                EndTime = slotEnd.ToString(@"hh\:mm"),
                IsAvailable = isAvailable
            });
        }

        return slots;
    }

    public async Task<List<BookingDto>> GetAllBookingsAsync()
    {
        var bookings = await _bookingRepo.GetAllAsync();
        var result = await Task.WhenAll(bookings.Select(MapToDto));
        return result.ToList();
    }

    public async Task<List<BookingDto>> GetPendingBookingsAsync()
    {
        var bookings = await _bookingRepo.GetPendingBookingsAsync();
        var result = await Task.WhenAll(bookings.Select(MapToDto));
        return result.ToList();
    }

    public async Task<(bool Success, string Message)> ApproveBookingAsync(int bookingId, int adminId, ApproveBookingDto dto)
    {
        var booking = await _bookingRepo.GetByIdAsync(bookingId);
        
        if (booking == null)
            return (false, "Booking not found");

        if (booking.Status != "Pending")
            return (false, "Only pending bookings can be approved/rejected");

        if (dto.Approve)
        {
            booking.Status = "Confirmed";
            booking.ApprovedByAdminId = adminId;
            booking.ApprovedAt = DateTime.UtcNow;
        }
        else
        {
            booking.Status = "Cancelled";
            booking.CancellationReason = dto.Remarks ?? "Rejected by admin";
            booking.CancelledAt = DateTime.UtcNow;
        }

        await _bookingRepo.UpdateAsync(booking);

        return (true, dto.Approve ? "Booking approved successfully" : "Booking rejected");
    }

    private async Task<BookingDto> MapToDto(Booking booking)
    {
        return new BookingDto
        {
            Id = booking.Id,
            StudentId = booking.StudentId,
            StudentName = $"{booking.Student.FirstName} {booking.Student.LastName}",
            StudentEmail = booking.Student.Email,
            FacilityId = booking.FacilityId,
            FacilityName = booking.Facility.Name,
            SportType = booking.Facility.SportType,
            BookingDate = booking.BookingDate,
            StartTime = booking.StartTime.ToString(@"hh\:mm"),
            EndTime = booking.EndTime.ToString(@"hh\:mm"),
            NumberOfPlayers = booking.NumberOfPlayers,
            Purpose = booking.Purpose,
            Status = booking.Status,
            CancellationReason = booking.CancellationReason,
            TotalAmount = booking.TotalAmount,
            CreatedAt = booking.CreatedAt,
            ApprovedAt = booking.ApprovedAt,
            ApprovedByAdminName = booking.ApprovedByAdmin != null 
                ? $"{booking.ApprovedByAdmin.FirstName} {booking.ApprovedByAdmin.LastName}" 
                : null
        };
    }
}
