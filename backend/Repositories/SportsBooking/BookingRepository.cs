using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.SportsBooking;

namespace UniVerse.Api.Repositories.SportsBooking;

public class BookingRepository
{
    private readonly AppDbContext _context;

    public BookingRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<Booking>> GetAllAsync()
    {
        return await _context.Bookings
            .Include(b => b.Facility)
            .Include(b => b.Student)
            .Include(b => b.ApprovedByAdmin)
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync();
    }

    public async Task<Booking?> GetByIdAsync(int id)
    {
        return await _context.Bookings
            .Include(b => b.Facility)
            .Include(b => b.Student)
            .Include(b => b.ApprovedByAdmin)
            .FirstOrDefaultAsync(b => b.Id == id);
    }

    public async Task<List<Booking>> GetByStudentIdAsync(int studentId)
    {
        return await _context.Bookings
            .Include(b => b.Facility)
            .Where(b => b.StudentId == studentId)
            .OrderByDescending(b => b.BookingDate)
            .ToListAsync();
    }

    public async Task<List<Booking>> GetByFacilityIdAsync(int facilityId, DateTime? date = null)
    {
        var query = _context.Bookings
            .Include(b => b.Student)
            .Where(b => b.FacilityId == facilityId && b.Status != "Cancelled");

        if (date.HasValue)
        {
            query = query.Where(b => b.BookingDate.Date == date.Value.Date);
        }

        return await query
            .OrderBy(b => b.BookingDate)
            .ThenBy(b => b.StartTime)
            .ToListAsync();
    }

    public async Task<bool> HasActiveBookingForDateAsync(int studentId, DateTime date)
    {
        return await _context.Bookings
            .AnyAsync(b => b.StudentId == studentId
                        && b.BookingDate.Date == date.Date
                        && (b.Status == "Confirmed" || b.Status == "Pending"));
    }

    public async Task<bool> HasTimeConflictAsync(int facilityId, DateTime date, TimeSpan startTime, TimeSpan endTime, int? excludeBookingId = null)
    {
        var query = _context.Bookings
            .Where(b => b.FacilityId == facilityId
                     && b.BookingDate.Date == date.Date
                     && (b.Status == "Confirmed" || b.Status == "Pending")
                     && startTime < b.EndTime
                     && endTime > b.StartTime);

        if (excludeBookingId.HasValue)
        {
            query = query.Where(b => b.Id != excludeBookingId.Value);
        }

        return await query.AnyAsync();
    }

    public async Task<Booking> CreateAsync(Booking booking)
    {
        _context.Bookings.Add(booking);
        await _context.SaveChangesAsync();
        return booking;
    }

    public async Task<Booking> UpdateAsync(Booking booking)
    {
        booking.UpdatedAt = DateTime.UtcNow;
        _context.Bookings.Update(booking);
        await _context.SaveChangesAsync();
        return booking;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var booking = await GetByIdAsync(id);
        if (booking == null) return false;

        _context.Bookings.Remove(booking);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<Booking>> GetPendingBookingsAsync()
    {
        return await _context.Bookings
            .Include(b => b.Facility)
            .Include(b => b.Student)
            .Where(b => b.Status == "Pending")
            .OrderBy(b => b.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<Booking>> GetUpcomingBookingsAsync(int studentId)
    {
        var today = DateTime.UtcNow.Date;
        return await _context.Bookings
            .Include(b => b.Facility)
            .Where(b => b.StudentId == studentId
                     && b.BookingDate >= today
                     && (b.Status == "Confirmed" || b.Status == "Pending"))
            .OrderBy(b => b.BookingDate)
            .ThenBy(b => b.StartTime)
            .ToListAsync();
    }
}
