using UniVerse.Api.DTOs.SportsCouncil;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Models.SportsBooking;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Models.SportsCouncil;

namespace UniVerse.Api.Repositories.SportsCouncil;

public interface ISportsCouncilRepository
{
    Task<List<User>> GetUsersAsync();
    Task<User?> GetUserByIdAsync(int userId);
    Task<Admin?> GetAdminByIdAsync(int adminId);
    Task<int> GetUsersCountAsync();
    Task<(int TotalBookings, int PendingApprovals, decimal TotalRevenue)> GetBookingSummaryAsync();

    Task<CouncilTask> CreateTaskAsync(CouncilTask task);
    Task<List<CouncilTask>> GetTasksAsync();
    Task<CouncilTask?> GetTaskByIdAsync(int taskId);
    Task UpdateTaskAsync(CouncilTask task);

    Task<PointsLogRecord> AddPointsAsync(PointsLogRecord pointsLog);
    Task<List<PointsLogRecord>> GetPointsByUserAsync(int userId);
    Task<List<PointsLogRecord>> GetAllPointsAsync();

    Task<AttendanceRecord> AddAttendanceAsync(AttendanceRecord attendance);
    Task<bool> AttendanceExistsAsync(int userId, DateTime date);
    Task<List<AttendanceRecord>> GetAttendanceByUserAsync(int userId);

    Task<List<Booking>> GetBookingsAsync();
    Task<Booking?> GetBookingByIdAsync(int bookingId);
    Task UpdateBookingAsync(Booking booking);

    Task<List<ActivityLog>> GetActivityLogsAsync(int count);
    Task AddActivityLogAsync(ActivityLog log);

    Task<List<BookingTrendPointDto>> GetBookingTrendsAsync();
    Task<List<Team>> GetTeamsAsync();
    Task<List<Player>> GetPlayersAsync();
    Task<List<CouncilEvent>> GetEventsAsync();
    Task<List<EventParticipant>> GetEventParticipantsAsync();
}
