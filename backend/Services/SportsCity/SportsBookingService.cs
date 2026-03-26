using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;

namespace UniVerse.Api.Services.SportsCity
{
    public interface IFacilityBookingService
    {
        Task<(bool Success, string Message, SportsBookingDto? Booking)> CreateBookingAsync(CreateSportsBookingDto dto);
        Task<List<SportsBookingDto>> GetStudentBookingsAsync(int studentId);
        Task<List<TodayBookingDto>> GetTodayBookingsAsync();
        Task<SportsBookingDto?> GetBookingByIdAsync(int bookingId);
        Task<List<ConnectedPlayerDto>> SearchPlayersAsync(string searchTerm, int? facilityId = null);
        Task<List<SportsBookingDto>> GetBookingHistoryAsync(int? studentId = null, int? facilityId = null, string? sportType = null);
    }

    public class FacilityBookingService : IFacilityBookingService
    {
        private readonly AppDbContext _context;
        private readonly IStudentSportPointsService _facilityPointsService;

        public FacilityBookingService(AppDbContext context, IStudentSportPointsService facilityPointsService)
        {
            _context = context;
            _facilityPointsService = facilityPointsService;
        }

        public async Task<(bool Success, string Message, SportsBookingDto? Booking)> CreateBookingAsync(CreateSportsBookingDto dto)
        {
            // Validation 1: Check if terms are agreed
            if (!dto.AgreeToTerms)
            {
                return (false, "You must agree to the terms and conditions", null);
            }

            // Validation 2: Check date restrictions (today or tomorrow only)
            var today = DateTime.Today;
            var tomorrow = today.AddDays(1);
            var bookingDate = dto.BookingDate.Date;

            if (bookingDate != today && bookingDate != tomorrow)
            {
                return (false, "Bookings are only allowed for today or tomorrow", null);
            }

            // Validation 3: Parse HH:mm and enforce full-hour boundaries.
            if (!TimeSpan.TryParseExact(dto.StartTime, @"hh\:mm", CultureInfo.InvariantCulture, out var startTime) ||
                !TimeSpan.TryParseExact(dto.EndTime, @"hh\:mm", CultureInfo.InvariantCulture, out var endTime))
            {
                return (false, "Invalid time format. Use HH:mm", null);
            }

            if (!IsHourBoundary(startTime) || !IsHourBoundary(endTime))
            {
                return (false, "Only 1-hour slots on :00 boundaries are allowed", null);
            }

            // Validation 3b: same-day bookings must be placed at least 1 hour before start time.
            var bookingStartLocal = bookingDate.Add(startTime);
            if (bookingStartLocal < DateTime.Now.AddHours(1))
            {
                return (false, "Bookings must be made at least 1 hour before the selected start time", null);
            }

            var openingTime = TimeSpan.FromHours(8);
            var closingTime = TimeSpan.FromHours(22);

            if (startTime < openingTime || endTime > closingTime)
            {
                return (false, "Booking time must be between 8:00 AM and 10:00 PM", null);
            }

            // Validation 4: Check if end time is after start time
            if (endTime <= startTime)
            {
                return (false, "End time must be after start time", null);
            }

            var duration = endTime - startTime;
            if (duration.TotalHours < 1 || duration.TotalHours > 14 || duration.TotalHours % 1 != 0)
            {
                return (false, "Booking must be selected in full-hour blocks", null);
            }

            var expectedPoints = (int)duration.TotalHours;
            if (dto.PointsUsed != expectedPoints)
            {
                return (false, $"Points used must equal selected hours ({expectedPoints})", null);
            }

            // Validation 5: Check if facility exists
            var facility = await _context.Facilities.FindAsync(dto.FacilityId);
            if (facility == null)
            {
                return (false, "Facility not found", null);
            }

            // Validation 6: Check if student exists
            var student = await _context.Users.FindAsync(dto.StudentId);
            if (student == null)
            {
                return (false, "Student not found", null);
            }

            // Validation 7: Check points availability for the selected sport.
            var hasPoints = await _facilityPointsService.CheckPointsAvailabilityByFacilityAsync(dto.StudentId, dto.FacilityId, dto.PointsUsed);
            if (!hasPoints)
            {
                return (false, "Insufficient points for this sport", null);
            }

            // Validation 8: Check for overlapping bookings for the same facility
            var hasOverlap = await _context.SportsBookings
                .AnyAsync(b => b.FacilityId == dto.FacilityId &&
                               b.BookingDate.Date == bookingDate &&
                               b.Status != "Rejected" &&
                               (
                                   (b.StartTime.CompareTo(dto.StartTime) <= 0 && b.EndTime.CompareTo(dto.StartTime) > 0) ||
                                   (b.StartTime.CompareTo(dto.EndTime) < 0 && b.EndTime.CompareTo(dto.EndTime) >= 0) ||
                                   (b.StartTime.CompareTo(dto.StartTime) >= 0 && b.EndTime.CompareTo(dto.EndTime) <= 0)
                               ));

            if (hasOverlap)
            {
                return (false, "This time slot overlaps with an existing booking", null);
            }

            // Validation 9: Check for student's own overlapping bookings
            var studentHasOverlap = await _context.SportsBookings
                .AnyAsync(b => b.StudentId == dto.StudentId &&
                               b.BookingDate.Date == bookingDate &&
                               b.Status != "Rejected" &&
                               (
                                   (b.StartTime.CompareTo(dto.StartTime) <= 0 && b.EndTime.CompareTo(dto.StartTime) > 0) ||
                                   (b.StartTime.CompareTo(dto.EndTime) < 0 && b.EndTime.CompareTo(dto.EndTime) >= 0) ||
                                   (b.StartTime.CompareTo(dto.StartTime) >= 0 && b.EndTime.CompareTo(dto.EndTime) <= 0)
                               ));

            if (studentHasOverlap)
            {
                return (false, "You already have a booking during this time", null);
            }

            // Validation 10: Validate connected players exist
            if (dto.ConnectedPlayerIds.Any())
            {
                var playerIds = dto.ConnectedPlayerIds.Distinct().ToList();
                var players = await _context.Users
                    .Where(u => playerIds.Contains(u.Id))
                    .CountAsync();

                if (players != playerIds.Count)
                {
                    return (false, "One or more connected players not found", null);
                }

                // Check if student is trying to add themselves as a connected player
                if (playerIds.Contains(dto.StudentId))
                {
                    return (false, "You cannot add yourself as a connected player", null);
                }
            }

            // All validations passed - create the booking
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                // Deduct points from the selected sport bucket.
                var deducted = await _facilityPointsService.DeductPointsByFacilityAsync(dto.StudentId, dto.FacilityId, dto.PointsUsed);
                if (!deducted)
                {
                    return (false, "Failed to deduct points", null);
                }

                // Create booking
                var booking = new UniVerse.Api.Models.SportsCity.SportsBooking
                {
                    StudentId = dto.StudentId,
                    FacilityId = dto.FacilityId,
                    BookingDate = bookingDate,
                    StartTime = dto.StartTime,
                    EndTime = dto.EndTime,
                    PointsUsed = dto.PointsUsed,
                    Status = "Approved",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                _context.SportsBookings.Add(booking);
                await _context.SaveChangesAsync();

                // Add connected players
                if (dto.ConnectedPlayerIds.Any())
                {
                    var connectedPlayers = dto.ConnectedPlayerIds.Distinct().Select(playerId => new BookingConnectedPlayer
                    {
                        BookingId = booking.Id,
                        PlayerId = playerId,
                        CreatedAt = DateTime.UtcNow
                    }).ToList();

                    _context.BookingConnectedPlayers.AddRange(connectedPlayers);
                    await _context.SaveChangesAsync();
                }

                await transaction.CommitAsync();

                // Return the created booking
                var bookingDto = await GetBookingByIdAsync(booking.Id);
                return (true, "Booking confirmed successfully", bookingDto);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return (false, $"Failed to create booking: {ex.Message}", null);
            }
        }

        private static bool IsHourBoundary(TimeSpan time)
        {
            return time.Minutes == 0;
        }

        public async Task<List<SportsBookingDto>> GetStudentBookingsAsync(int studentId)
        {
            var bookings = await _context.SportsBookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .Include(b => b.ConnectedPlayers)
                    .ThenInclude(cp => cp.Player)
                .Where(b => b.StudentId == studentId)
                .OrderByDescending(b => b.BookingDate)
                .ThenByDescending(b => b.StartTime)
                .ToListAsync();

            return bookings.Select(b => new SportsBookingDto
            {
                Id = b.Id,
                StudentId = b.StudentId,
                StudentName = $"{b.Student.FirstName} {b.Student.LastName}",
                StudentEmail = b.Student.Email,
                FacilityId = b.FacilityId,
                FacilityName = b.Facility.Name,
                FacilityLocation = b.Facility.Location,
                BookingDate = b.BookingDate,
                StartTime = b.StartTime,
                EndTime = b.EndTime,
                PointsUsed = b.PointsUsed,
                Status = b.Status,
                RejectionReason = b.RejectionReason,
                CreatedAt = b.CreatedAt,
                ConnectedPlayers = b.ConnectedPlayers.Select(cp => new ConnectedPlayerDto
                {
                    PlayerId = cp.PlayerId,
                    Name = $"{cp.Player.FirstName} {cp.Player.LastName}",
                    Email = cp.Player.Email,
                    StudentId = cp.Player.StudentId ?? "",
                    AvailablePoints = 0 // Will be calculated if needed
                }).ToList()
            }).ToList();
        }

        public async Task<List<TodayBookingDto>> GetTodayBookingsAsync()
        {
            var today = DateTime.Today;

            var bookings = await _context.SportsBookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .Where(b => b.BookingDate.Date == today)
                .OrderBy(b => b.StartTime)
                .ToListAsync();

            return bookings.Select(b => new TodayBookingDto
            {
                Id = b.Id,
                StudentName = $"{b.Student.FirstName} {b.Student.LastName}",
                FacilityName = b.Facility.Name,
                TimeSlot = $"{b.StartTime} - {b.EndTime}",
                Status = b.Status
            }).ToList();
        }

        public async Task<SportsBookingDto?> GetBookingByIdAsync(int bookingId)
        {
            var booking = await _context.SportsBookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .Include(b => b.ConnectedPlayers)
                    .ThenInclude(cp => cp.Player)
                .FirstOrDefaultAsync(b => b.Id == bookingId);

            if (booking == null)
                return null;

            return new SportsBookingDto
            {
                Id = booking.Id,
                StudentId = booking.StudentId,
                StudentName = $"{booking.Student.FirstName} {booking.Student.LastName}",
                StudentEmail = booking.Student.Email,
                FacilityId = booking.FacilityId,
                FacilityName = booking.Facility.Name,
                FacilityLocation = booking.Facility.Location,
                BookingDate = booking.BookingDate,
                StartTime = booking.StartTime,
                EndTime = booking.EndTime,
                PointsUsed = booking.PointsUsed,
                Status = booking.Status,
                RejectionReason = booking.RejectionReason,
                CreatedAt = booking.CreatedAt,
                ConnectedPlayers = booking.ConnectedPlayers.Select(cp => new ConnectedPlayerDto
                {
                    PlayerId = cp.PlayerId,
                    Name = $"{cp.Player.FirstName} {cp.Player.LastName}",
                    Email = cp.Player.Email,
                    StudentId = cp.Player.StudentId ?? "",
                    AvailablePoints = 0
                }).ToList()
            };
        }

        public async Task<List<ConnectedPlayerDto>> SearchPlayersAsync(string searchTerm, int? facilityId = null)
        {
            if (string.IsNullOrWhiteSpace(searchTerm))
                return new List<ConnectedPlayerDto>();

            var players = await _context.Users
                .Where(u => u.Role == "NormalStudent" &&
                           (u.FirstName.Contains(searchTerm) ||
                            u.LastName.Contains(searchTerm) ||
                            u.Email.Contains(searchTerm) ||
                            (u.StudentId != null && u.StudentId.Contains(searchTerm))))
                .Take(10)
                .ToListAsync();

            var playerDtos = new List<ConnectedPlayerDto>();

            foreach (var player in players)
            {
                int availablePoints;

                if (facilityId.HasValue)
                {
                    var points = await _facilityPointsService.GetFacilityPointsDtoAsync(player.Id, facilityId.Value);
                    availablePoints = points?.RemainingPoints ?? 10;
                }
                else
                {
                    // Default when no facility context is supplied.
                    availablePoints = 10;
                }

                playerDtos.Add(new ConnectedPlayerDto
                {
                    PlayerId = player.Id,
                    Name = $"{player.FirstName} {player.LastName}",
                    Email = player.Email,
                    StudentId = player.StudentId ?? "",
                    AvailablePoints = availablePoints
                });
            }

            return playerDtos;
        }

        public async Task<List<SportsBookingDto>> GetBookingHistoryAsync(int? studentId = null, int? facilityId = null, string? sportType = null)
        {
            var query = _context.SportsBookings
                .Include(b => b.Student)
                .Include(b => b.Facility)
                .Include(b => b.ConnectedPlayers)
                    .ThenInclude(cp => cp.Player)
                .AsQueryable();

            // Filter by student if provided
            if (studentId.HasValue)
            {
                query = query.Where(b => b.StudentId == studentId.Value);
            }

            // Filter by facility if provided
            if (facilityId.HasValue)
            {
                query = query.Where(b => b.FacilityId == facilityId.Value);
            }

            // Filter by sport type if provided
            if (!string.IsNullOrEmpty(sportType))
            {
                query = query.Where(b => b.Facility.SportType == sportType);
            }

            var bookings = await query
                .OrderByDescending(b => b.BookingDate)
                .ThenByDescending(b => b.StartTime)
                .ToListAsync();

            return bookings.Select(b => new SportsBookingDto
            {
                Id = b.Id,
                StudentId = b.StudentId,
                StudentName = $"{b.Student.FirstName} {b.Student.LastName}",
                StudentEmail = b.Student.Email,
                FacilityId = b.FacilityId,
                FacilityName = b.Facility.Name,
                FacilityLocation = b.Facility.Location,
                SportType = b.Facility.SportType,
                BookingDate = b.BookingDate,
                StartTime = b.StartTime,
                EndTime = b.EndTime,
                PointsUsed = b.PointsUsed,
                Status = b.Status,
                RejectionReason = b.RejectionReason,
                CreatedAt = b.CreatedAt,
                ConnectedPlayers = b.ConnectedPlayers.Select(cp => new ConnectedPlayerDto
                {
                    PlayerId = cp.PlayerId,
                    Name = $"{cp.Player.FirstName} {cp.Player.LastName}",
                    Email = cp.Player.Email,
                    StudentId = cp.Player.StudentId ?? "",
                    AvailablePoints = 0
                }).ToList()
            }).ToList();
        }
    }
}
