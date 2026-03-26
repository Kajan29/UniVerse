using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.SportsCouncil;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Models.SportsBooking;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Models.SportsCouncil;

namespace UniVerse.Api.Repositories.SportsCouncil;

public class SportsCouncilRepository : ISportsCouncilRepository
{
    private readonly AppDbContext _appDbContext;
    private readonly SportsDbContext _sportsDbContext;
    private bool _councilTablesEnsured;

    public SportsCouncilRepository(AppDbContext appDbContext, SportsDbContext sportsDbContext)
    {
        _appDbContext = appDbContext;
        _sportsDbContext = sportsDbContext;
    }

    public async Task<List<User>> GetUsersAsync()
        => await _appDbContext.Users
            .Include(u => u.ClubMemberships)
            .Where(u => u.ClubMemberships.Any(m => m.IsActive && m.ClubType == Clubs.SportsClub))
            .AsNoTracking()
            .ToListAsync();

    public async Task<User?> GetUserByIdAsync(int userId)
        => await _appDbContext.Users.Include(u => u.ClubMemberships).FirstOrDefaultAsync(u => u.Id == userId);

    public async Task<Admin?> GetAdminByIdAsync(int adminId)
        => await _appDbContext.Admins.AsNoTracking().FirstOrDefaultAsync(a => a.Id == adminId);

    public async Task<int> GetUsersCountAsync()
        => await _appDbContext.Users
            .AsNoTracking()
            .CountAsync(u => u.ClubMemberships.Any(m => m.IsActive && m.ClubType == Clubs.SportsClub));

    public async Task<(int TotalBookings, int PendingApprovals, decimal TotalRevenue)> GetBookingSummaryAsync()
    {
        try
        {
            var totalBookings = await _appDbContext.Bookings.AsNoTracking().CountAsync();
            var pendingApprovals = await _appDbContext.Bookings.AsNoTracking().CountAsync(b => b.Status == "Pending");
            var totalRevenue = await _appDbContext.Bookings
                .AsNoTracking()
                .Where(b => b.Status == "Confirmed" || b.Status == "Completed")
                .Select(b => (decimal?)b.TotalAmount)
                .SumAsync() ?? 0m;

            return (totalBookings, pendingApprovals, totalRevenue);
        }
        catch
        {
            try
            {
                // Legacy deployments may only have sportsbookings; keep dashboard available.
                var totalBookings = await _appDbContext.SportsBookings.AsNoTracking().CountAsync();
                var pendingApprovals = await _appDbContext.SportsBookings.AsNoTracking().CountAsync(b => b.Status == "Pending");

                return (totalBookings, pendingApprovals, 0m);
            }
            catch
            {
                return (0, 0, 0m);
            }
        }
    }

    public async Task<CouncilTask> CreateTaskAsync(CouncilTask task)
    {
        _appDbContext.Set<CouncilTask>().Add(task);
        await _appDbContext.SaveChangesAsync();
        return task;
    }

    public async Task<List<CouncilTask>> GetTasksAsync()
    {
        try
        {
            return await _appDbContext.Set<CouncilTask>()
                .AsNoTracking()
                .OrderBy(t => t.Deadline)
                .ToListAsync();
        }
        catch (Exception ex) when (IsOptionalCouncilTableError(ex))
        {
            return new List<CouncilTask>();
        }
    }

    public async Task<CouncilTask?> GetTaskByIdAsync(int taskId)
        => await _appDbContext.Set<CouncilTask>().FirstOrDefaultAsync(t => t.Id == taskId);

    public async Task UpdateTaskAsync(CouncilTask task)
    {
        _appDbContext.Set<CouncilTask>().Update(task);
        await _appDbContext.SaveChangesAsync();
    }

    public async Task<PointsLogRecord> AddPointsAsync(PointsLogRecord pointsLog)
    {
        await EnsureCouncilTablesAsync();
        _appDbContext.Set<PointsLogRecord>().Add(pointsLog);
        await _appDbContext.SaveChangesAsync();
        return pointsLog;
    }

    public async Task<List<PointsLogRecord>> GetPointsByUserAsync(int userId)
    {
        await EnsureCouncilTablesAsync();
        try
        {
            return await _appDbContext.Set<PointsLogRecord>()
                .Where(p => p.UserId == userId)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync();
        }
        catch (Exception ex) when (IsOptionalCouncilTableError(ex))
        {
            return new List<PointsLogRecord>();
        }
    }

    public async Task<List<PointsLogRecord>> GetAllPointsAsync()
    {
        await EnsureCouncilTablesAsync();
        try
        {
            return await _appDbContext.Set<PointsLogRecord>().AsNoTracking().ToListAsync();
        }
        catch (Exception ex) when (IsOptionalCouncilTableError(ex))
        {
            return new List<PointsLogRecord>();
        }
    }

    public async Task<AttendanceRecord> AddAttendanceAsync(AttendanceRecord attendance)
    {
        await EnsureCouncilTablesAsync();
        _appDbContext.Set<AttendanceRecord>().Add(attendance);
        await _appDbContext.SaveChangesAsync();
        return attendance;
    }

    public async Task<bool> AttendanceExistsAsync(int userId, DateTime date)
    {
        await EnsureCouncilTablesAsync();
        return await _appDbContext.Set<AttendanceRecord>().AnyAsync(a => a.UserId == userId && a.Date.Date == date.Date);
    }

    public async Task<List<AttendanceRecord>> GetAttendanceByUserAsync(int userId)
    {
        await EnsureCouncilTablesAsync();
        try
        {
            return await _appDbContext.Set<AttendanceRecord>()
                .Where(a => a.UserId == userId)
                .OrderByDescending(a => a.Date)
                .ToListAsync();
        }
        catch (Exception ex) when (IsOptionalCouncilTableError(ex))
        {
            return new List<AttendanceRecord>();
        }
    }

    public async Task<List<Booking>> GetBookingsAsync()
    {
        try
        {
            return await _appDbContext.Bookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .AsNoTracking()
                .OrderByDescending(b => b.BookingDate)
                .ToListAsync();
        }
            catch
        {
            var sportsBookings = await _appDbContext.SportsBookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .AsNoTracking()
                .OrderByDescending(b => b.BookingDate)
                .ToListAsync();

            return sportsBookings.Select(MapSportsBookingToBooking).ToList();
        }
    }

    public async Task<Booking?> GetBookingByIdAsync(int bookingId)
    {
        try
        {
            return await _appDbContext.Bookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .FirstOrDefaultAsync(b => b.Id == bookingId);
        }
            catch
        {
            var sportsBooking = await _appDbContext.SportsBookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .FirstOrDefaultAsync(b => b.Id == bookingId);

            return sportsBooking == null ? null : MapSportsBookingToBooking(sportsBooking);
        }
    }

    public async Task UpdateBookingAsync(Booking booking)
    {
        try
        {
            _appDbContext.Bookings.Update(booking);
            await _appDbContext.SaveChangesAsync();
        }
        catch
        {
            var sportsBooking = await _appDbContext.SportsBookings.FirstOrDefaultAsync(b => b.Id == booking.Id)
                ?? throw new InvalidOperationException("Booking not found.");

            sportsBooking.Status = MapStatusToSportsBooking(booking.Status);
            sportsBooking.RejectionReason = booking.CancellationReason;
            sportsBooking.ApprovedAt = booking.ApprovedAt;
            sportsBooking.RejectedAt = booking.CancelledAt;
            sportsBooking.ApprovedBy = booking.ApprovedByAdminId;
            sportsBooking.UpdatedAt = DateTime.UtcNow;

            _appDbContext.SportsBookings.Update(sportsBooking);
            await _appDbContext.SaveChangesAsync();
        }
    }

    public async Task<List<ActivityLog>> GetActivityLogsAsync(int count)
        => await _appDbContext.ActivityLogs
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .Take(count)
            .ToListAsync();

    public async Task AddActivityLogAsync(ActivityLog log)
    {
        _appDbContext.ActivityLogs.Add(log);
        await _appDbContext.SaveChangesAsync();
    }

    public async Task<List<BookingTrendPointDto>> GetBookingTrendsAsync()
    {
        try
        {
            var bookings = await _appDbContext.Bookings
                .Where(b => b.BookingDate >= DateTime.UtcNow.AddMonths(-6))
                .AsNoTracking()
                .ToListAsync();

            return await BuildTrendPointsAsync(bookings.Select(b => (b.BookingDate, b.FacilityId)).ToList());
        }
        catch
        {
            try
            {
                var sportsBookings = await _appDbContext.SportsBookings
                    .Where(b => b.BookingDate >= DateTime.UtcNow.AddMonths(-6))
                    .AsNoTracking()
                    .ToListAsync();

                return await BuildTrendPointsAsync(sportsBookings.Select(b => (b.BookingDate, b.FacilityId)).ToList());
            }
            catch
            {
                return new List<BookingTrendPointDto>();
            }
        }
    }

    private async Task<List<BookingTrendPointDto>> BuildTrendPointsAsync(List<(DateTime BookingDate, int FacilityId)> rows)
    {
        Dictionary<int, string> facilityById;
        try
        {
            facilityById = await _appDbContext.Facilities
                .AsNoTracking()
                .ToDictionaryAsync(f => f.Id, f => f.SportType ?? string.Empty);
        }
        catch
        {
            facilityById = new Dictionary<int, string>();
        }

        return rows
            .GroupBy(b => new { b.BookingDate.Year, b.BookingDate.Month })
            .OrderBy(g => g.Key.Year)
            .ThenBy(g => g.Key.Month)
            .Select(g => new BookingTrendPointDto
            {
                Month = new DateTime(g.Key.Year, g.Key.Month, 1).ToString("MMM"),
                Futsal = g.Count(x => facilityById.GetValueOrDefault(x.FacilityId, string.Empty).ToLower().Contains("futsal")),
                Badminton = g.Count(x => facilityById.GetValueOrDefault(x.FacilityId, string.Empty).ToLower().Contains("badminton")),
                Basketball = g.Count(x => facilityById.GetValueOrDefault(x.FacilityId, string.Empty).ToLower().Contains("basketball"))
            })
            .ToList();
    }

    private static Booking MapSportsBookingToBooking(UniVerse.Api.Models.SportsCity.SportsBooking source)
    {
        return new Booking
        {
            Id = source.Id,
            StudentId = source.StudentId,
            FacilityId = source.FacilityId,
            BookingDate = source.BookingDate,
            StartTime = TimeSpan.TryParse(source.StartTime, out var parsedStart) ? parsedStart : TimeSpan.Zero,
            EndTime = TimeSpan.TryParse(source.EndTime, out var parsedEnd) ? parsedEnd : TimeSpan.Zero,
            NumberOfPlayers = Math.Max(source.PointsUsed, 1),
            Purpose = "Sports booking",
            Status = source.Status,
            CancellationReason = source.RejectionReason,
            CancelledAt = source.RejectedAt,
            ApprovedByAdminId = source.ApprovedBy,
            ApprovedAt = source.ApprovedAt,
            TotalAmount = 0m,
            CreatedAt = source.CreatedAt,
            UpdatedAt = source.UpdatedAt,
            Facility = source.Facility,
            Student = source.Student,
            ApprovedByAdmin = source.ApprovedByAdmin
        };
    }

    private static string MapStatusToSportsBooking(string status)
    {
        return status switch
        {
            "Confirmed" => "Approved",
            "Cancelled" => "Rejected",
            _ => status
        };
    }

    private static bool IsOptionalCouncilTableError(Exception ex)
    {
        var message = ex.ToString();
        return message.Contains("doesn't exist", StringComparison.OrdinalIgnoreCase)
               || message.Contains("Unknown column", StringComparison.OrdinalIgnoreCase)
               || message.Contains("no such table", StringComparison.OrdinalIgnoreCase)
               || message.Contains("tasks", StringComparison.OrdinalIgnoreCase);
    }

    public async Task<List<Team>> GetTeamsAsync()
        => await _sportsDbContext.Teams.Include(t => t.Players).AsNoTracking().ToListAsync();

    public async Task<List<Player>> GetPlayersAsync()
        => await _sportsDbContext.Players.AsNoTracking().ToListAsync();

    public async Task<List<CouncilEvent>> GetEventsAsync()
    {
        await EnsureCouncilTablesAsync();
        try
        {
            return await _appDbContext.Set<CouncilEvent>().AsNoTracking().OrderBy(e => e.Date).ToListAsync();
        }
        catch (Exception ex) when (IsOptionalCouncilTableError(ex))
        {
            return new List<CouncilEvent>();
        }
    }

    public async Task<List<EventParticipant>> GetEventParticipantsAsync()
    {
        await EnsureCouncilTablesAsync();
        try
        {
            return await _appDbContext.Set<EventParticipant>().AsNoTracking().ToListAsync();
        }
        catch (Exception ex) when (IsOptionalCouncilTableError(ex))
        {
            return new List<EventParticipant>();
        }
    }

    private async Task EnsureCouncilTablesAsync()
    {
        if (_councilTablesEnsured)
            return;

        try
        {
            await _appDbContext.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `attendance` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `UserId` int NOT NULL,
                    `Date` datetime(6) NOT NULL,
                    `Status` varchar(20) NOT NULL,
                    `RecordedBy` int NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    PRIMARY KEY (`Id`),
                    UNIQUE KEY `IX_attendance_UserId_Date` (`UserId`, `Date`)
                );
            ");

            await _appDbContext.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `pointslog` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `UserId` int NOT NULL,
                    `Points` int NOT NULL,
                    `Reason` varchar(500) NOT NULL,
                    `CreatedBy` int NOT NULL,
                    `CreatedAt` datetime(6) NOT NULL,
                    PRIMARY KEY (`Id`),
                    INDEX `IX_pointslog_UserId_CreatedAt` (`UserId`, `CreatedAt`)
                );
            ");

            await _appDbContext.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `events` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `Name` varchar(200) NOT NULL,
                    `Date` datetime(6) NOT NULL,
                    `Location` varchar(250) NOT NULL,
                    PRIMARY KEY (`Id`)
                );
            ");

            await _appDbContext.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS `eventparticipants` (
                    `Id` int NOT NULL AUTO_INCREMENT,
                    `EventId` int NOT NULL,
                    `UserId` int NOT NULL,
                    PRIMARY KEY (`Id`),
                    UNIQUE KEY `IX_eventparticipants_EventId_UserId` (`EventId`, `UserId`)
                );
            ");

            _councilTablesEnsured = true;
        }
        catch
        {
            // Let normal query flow handle errors/fallbacks if DB is unavailable.
        }
    }
}
