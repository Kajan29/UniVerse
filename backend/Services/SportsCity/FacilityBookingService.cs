using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Services.SportsCity
{
    public interface IFacilityBookingService
    {
        Task<(bool Success, string Message, SportsBookingDto? Booking)> CreateBookingAsync(CreateSportsBookingDto dto);
        Task<List<PendingBookingInviteDto>> GetPendingInvitesAsync(int studentId);
        Task<(bool Success, string Message, SportsBookingDto? Booking)> RespondToInviteAsync(int studentId, RespondBookingInviteDto dto);
        Task<List<SportsBookingDto>> GetStudentBookingsAsync(int studentId);
        Task<List<TodayBookingDto>> GetTodayBookingsAsync();
        Task<SportsBookingDto?> GetBookingByIdAsync(int bookingId);
        Task<List<ConnectedPlayerDto>> SearchPlayersAsync(string searchTerm, int? facilityId = null, int? excludeUserId = null);
        Task<List<SportsBookingDto>> GetBookingHistoryAsync(int? studentId = null, int? facilityId = null, string? sportType = null);
    }

    public class FacilityBookingService : IFacilityBookingService
    {
        private readonly AppDbContext _context;
        private readonly IStudentSportPointsService _facilityPointsService;
        private readonly INotificationService _notificationService;
        private bool _inviteSchemaChecked;

        private const string BookingStatusPending = "Pending";
        private const string BookingStatusApproved = "Approved";
        private const string BookingStatusRejected = "Rejected";

        private const string InviteStatusPending = "Pending";
        private const string InviteStatusAccepted = "Accepted";
        private const string InviteStatusRejected = "Rejected";
        private const string InviteStatusExpired = "Expired";

        private static readonly TimeSpan InviteWindow = TimeSpan.FromMinutes(5);

        public FacilityBookingService(
            AppDbContext context,
            IStudentSportPointsService facilityPointsService,
            INotificationService notificationService)
        {
            _context = context;
            _facilityPointsService = facilityPointsService;
            _notificationService = notificationService;
        }

        public async Task<(bool Success, string Message, SportsBookingDto? Booking)> CreateBookingAsync(CreateSportsBookingDto dto)
        {
            await ExpirePendingInvitesAsync();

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
                               b.Status != BookingStatusRejected &&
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
                               b.Status != BookingStatusRejected &&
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
            var executionStrategy = _context.Database.CreateExecutionStrategy();
            var createdBookingId = 0;
            var distinctInvitedPlayerIds = dto.ConnectedPlayerIds.Distinct().ToList();

            try
            {
                await executionStrategy.ExecuteAsync(async () =>
                {
                    await using var transaction = await _context.Database.BeginTransactionAsync();

                    // Deduct points from the selected sport bucket.
                    var deducted = await _facilityPointsService.DeductPointsByFacilityAsync(dto.StudentId, dto.FacilityId, dto.PointsUsed);
                    if (!deducted)
                    {
                        throw new InvalidOperationException("Failed to deduct points");
                    }

                    var hasInvitedPlayers = distinctInvitedPlayerIds.Any();
                    var nowUtc = DateTime.UtcNow;
                    var inviteExpiryUtc = hasInvitedPlayers ? nowUtc.Add(InviteWindow) : (DateTime?)null;

                    // Create booking
                    var booking = new UniVerse.Api.Models.SportsCity.SportsBooking
                    {
                        StudentId = dto.StudentId,
                        FacilityId = dto.FacilityId,
                        BookingDate = bookingDate,
                        StartTime = dto.StartTime,
                        EndTime = dto.EndTime,
                        PointsUsed = dto.PointsUsed,
                        Status = hasInvitedPlayers ? BookingStatusPending : BookingStatusApproved,
                        InviteExpiresAt = inviteExpiryUtc,
                        ApprovedAt = hasInvitedPlayers ? null : nowUtc,
                        CreatedAt = nowUtc,
                        UpdatedAt = nowUtc
                    };

                    _context.SportsBookings.Add(booking);
                    await _context.SaveChangesAsync();

                    if (hasInvitedPlayers)
                    {
                        var connectedPlayers = distinctInvitedPlayerIds.Select(playerId => new BookingConnectedPlayer
                        {
                            BookingId = booking.Id,
                            PlayerId = playerId,
                            InviteStatus = InviteStatusPending,
                            InviteSentAt = nowUtc,
                            InviteExpiresAt = inviteExpiryUtc,
                            CreatedAt = nowUtc
                        }).ToList();

                        _context.BookingConnectedPlayers.AddRange(connectedPlayers);
                        await _context.SaveChangesAsync();
                    }

                    await transaction.CommitAsync();
                    createdBookingId = booking.Id;
                });

                if (distinctInvitedPlayerIds.Any())
                {
                    var bookingDto = await GetBookingByIdAsync(createdBookingId);
                    var inviteExpiryUtc = bookingDto?.InviteExpiresAt;

                    foreach (var invitedPlayerId in distinctInvitedPlayerIds)
                    {
                        await _notificationService.NotifyUserAsync(invitedPlayerId, new NotificationMessageDto
                        {
                            Type = "sports-booking-invite",
                            Title = "Sports booking invite",
                            Message = $"{student.FirstName} {student.LastName} invited you for {facility.Name} on {bookingDate:yyyy-MM-dd} ({dto.StartTime}-{dto.EndTime}). Accept within 5 minutes.",
                            Data = new
                            {
                                bookingId = createdBookingId,
                                facilityId = facility.Id,
                                facilityName = facility.Name,
                                bookingDate,
                                startTime = dto.StartTime,
                                endTime = dto.EndTime,
                                expiresAtUtc = inviteExpiryUtc
                            }
                        });
                    }

                    return (true, "Invite sent. Booking stays pending until all invited players accept within 5 minutes.", bookingDto);
                }

                return (true, "Booking confirmed successfully", await GetBookingByIdAsync(createdBookingId));
            }
            catch (Exception ex)
            {
                return (false, $"Failed to create booking: {ex.Message}", null);
            }
        }

        private static bool IsHourBoundary(TimeSpan time)
        {
            return time.Minutes == 0;
        }

        public async Task<List<PendingBookingInviteDto>> GetPendingInvitesAsync(int studentId)
        {
            await ExpirePendingInvitesAsync();

            var nowUtc = DateTime.UtcNow;

            var invites = await _context.BookingConnectedPlayers
                .Include(cp => cp.Booking)
                    .ThenInclude(b => b.Facility)
                .Include(cp => cp.Booking)
                    .ThenInclude(b => b.Student)
                .Where(cp => cp.PlayerId == studentId &&
                             cp.InviteStatus == InviteStatusPending &&
                             cp.Booking.Status == BookingStatusPending &&
                             cp.InviteExpiresAt.HasValue &&
                             cp.InviteExpiresAt.Value > nowUtc)
                .OrderBy(cp => cp.InviteExpiresAt)
                .ToListAsync();

            return invites.Select(cp => new PendingBookingInviteDto
            {
                BookingId = cp.BookingId,
                FacilityId = cp.Booking.FacilityId,
                FacilityName = cp.Booking.Facility.Name,
                FacilityLocation = cp.Booking.Facility.Location,
                SportType = cp.Booking.Facility.SportType,
                InvitedByStudentId = cp.Booking.StudentId,
                InvitedByName = $"{cp.Booking.Student.FirstName} {cp.Booking.Student.LastName}",
                BookingDate = cp.Booking.BookingDate,
                StartTime = cp.Booking.StartTime,
                EndTime = cp.Booking.EndTime,
                InviteExpiresAt = cp.InviteExpiresAt!.Value,
                InviteSentAt = cp.InviteSentAt
            }).ToList();
        }

        public async Task<(bool Success, string Message, SportsBookingDto? Booking)> RespondToInviteAsync(int studentId, RespondBookingInviteDto dto)
        {
            await ExpirePendingInvitesAsync();

            var normalizedResponse = dto.Response.Trim();
            var nowUtc = DateTime.UtcNow;

            var invite = await _context.BookingConnectedPlayers
                .Include(cp => cp.Booking)
                    .ThenInclude(b => b.Facility)
                .Include(cp => cp.Booking)
                    .ThenInclude(b => b.Student)
                .Include(cp => cp.Booking)
                    .ThenInclude(b => b.ConnectedPlayers)
                .FirstOrDefaultAsync(cp => cp.BookingId == dto.BookingId && cp.PlayerId == studentId);

            if (invite == null)
            {
                return (false, "Invite not found", null);
            }

            if (invite.Booking.Status != BookingStatusPending)
            {
                return (false, "This booking is already finalized", await GetBookingByIdAsync(invite.BookingId));
            }

            if (invite.InviteStatus != InviteStatusPending)
            {
                return (false, "This invite is already responded", await GetBookingByIdAsync(invite.BookingId));
            }

            var inviteExpiresAt = invite.InviteExpiresAt ?? invite.Booking.InviteExpiresAt;
            if (inviteExpiresAt.HasValue && inviteExpiresAt.Value <= nowUtc)
            {
                await RejectBookingAsync(invite.Booking, "Invite expired after 5 minutes", InviteStatusExpired, nowUtc);
                return (false, "Invite expired. Booking rejected.", await GetBookingByIdAsync(invite.BookingId));
            }

            if (string.Equals(normalizedResponse, "Reject", StringComparison.OrdinalIgnoreCase))
            {
                invite.InviteStatus = InviteStatusRejected;
                invite.RespondedAt = nowUtc;

                await RejectBookingAsync(
                    invite.Booking,
                    "An invited player rejected the booking request",
                    InviteStatusRejected,
                    nowUtc);

                await _notificationService.NotifyUserAsync(invite.Booking.StudentId, new NotificationMessageDto
                {
                    Type = "sports-booking-rejected",
                    Title = "Booking rejected",
                    Message = "An invited player rejected your booking. Points were refunded.",
                    Data = new { bookingId = invite.BookingId }
                });

                return (true, "Invite rejected and booking cancelled", await GetBookingByIdAsync(invite.BookingId));
            }

            invite.InviteStatus = InviteStatusAccepted;
            invite.RespondedAt = nowUtc;
            invite.Booking.UpdatedAt = nowUtc;

            var allAccepted = invite.Booking.ConnectedPlayers.All(cp =>
                cp.PlayerId == studentId
                    ? InviteStatusAccepted == invite.InviteStatus
                    : cp.InviteStatus == InviteStatusAccepted);

            if (allAccepted)
            {
                invite.Booking.Status = BookingStatusApproved;
                invite.Booking.ApprovedAt = nowUtc;
                invite.Booking.InviteExpiresAt = null;
                invite.Booking.RejectionReason = null;
            }

            await _context.SaveChangesAsync();

            if (allAccepted)
            {
                await _notificationService.NotifyUserAsync(invite.Booking.StudentId, new NotificationMessageDto
                {
                    Type = "sports-booking-approved",
                    Title = "Booking approved",
                    Message = "All invited players accepted. Your booking is now approved.",
                    Data = new { bookingId = invite.BookingId }
                });

                return (true, "Invite accepted. Booking approved.", await GetBookingByIdAsync(invite.BookingId));
            }

            await _notificationService.NotifyUserAsync(invite.Booking.StudentId, new NotificationMessageDto
            {
                Type = "sports-booking-partial-accept",
                Title = "Invite accepted",
                Message = "One invited player accepted. Waiting for remaining responses.",
                Data = new { bookingId = invite.BookingId }
            });

            return (true, "Invite accepted. Waiting for other invited players.", await GetBookingByIdAsync(invite.BookingId));
        }

        public async Task<List<SportsBookingDto>> GetStudentBookingsAsync(int studentId)
        {
            await ExpirePendingInvitesAsync();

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
                InviteExpiresAt = b.InviteExpiresAt,
                CreatedAt = b.CreatedAt,
                ConnectedPlayers = b.ConnectedPlayers.Select(cp => new ConnectedPlayerDto
                {
                    PlayerId = cp.PlayerId,
                    Name = $"{cp.Player.FirstName} {cp.Player.LastName}",
                    Email = cp.Player.Email,
                    StudentId = cp.Player.StudentId ?? "",
                    AvailablePoints = 0,
                    InviteStatus = cp.InviteStatus,
                    InviteExpiresAt = cp.InviteExpiresAt,
                    RespondedAt = cp.RespondedAt
                }).ToList()
            }).ToList();
        }

        public async Task<List<TodayBookingDto>> GetTodayBookingsAsync()
        {
            await ExpirePendingInvitesAsync();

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
            await ExpirePendingInvitesAsync();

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
                InviteExpiresAt = booking.InviteExpiresAt,
                CreatedAt = booking.CreatedAt,
                ConnectedPlayers = booking.ConnectedPlayers.Select(cp => new ConnectedPlayerDto
                {
                    PlayerId = cp.PlayerId,
                    Name = $"{cp.Player.FirstName} {cp.Player.LastName}",
                    Email = cp.Player.Email,
                    StudentId = cp.Player.StudentId ?? "",
                    AvailablePoints = 0,
                    InviteStatus = cp.InviteStatus,
                    InviteExpiresAt = cp.InviteExpiresAt,
                    RespondedAt = cp.RespondedAt
                }).ToList()
            };
        }

        public async Task<List<ConnectedPlayerDto>> SearchPlayersAsync(string searchTerm, int? facilityId = null, int? excludeUserId = null)
        {
            var term = searchTerm?.Trim();

            var playersQuery = _context.Users.AsQueryable();

            if (excludeUserId.HasValue)
            {
                playersQuery = playersQuery.Where(u => u.Id != excludeUserId.Value);
            }

            if (!string.IsNullOrWhiteSpace(term))
            {
                playersQuery = playersQuery.Where(u =>
                    u.FirstName.Contains(term) ||
                    u.LastName.Contains(term) ||
                    (u.StudentId != null && u.StudentId.Contains(term)));
            }

            var players = await playersQuery
                .OrderBy(u => u.FirstName)
                .ThenBy(u => u.LastName)
                .Take(1000)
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
            await ExpirePendingInvitesAsync();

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
                InviteExpiresAt = b.InviteExpiresAt,
                CreatedAt = b.CreatedAt,
                ConnectedPlayers = b.ConnectedPlayers.Select(cp => new ConnectedPlayerDto
                {
                    PlayerId = cp.PlayerId,
                    Name = $"{cp.Player.FirstName} {cp.Player.LastName}",
                    Email = cp.Player.Email,
                    StudentId = cp.Player.StudentId ?? "",
                    AvailablePoints = 0,
                    InviteStatus = cp.InviteStatus,
                    InviteExpiresAt = cp.InviteExpiresAt,
                    RespondedAt = cp.RespondedAt
                }).ToList()
            }).ToList();
        }

        private async Task ExpirePendingInvitesAsync()
        {
            var nowUtc = DateTime.UtcNow;

            List<UniVerse.Api.Models.SportsCity.SportsBooking> pendingBookings;

            try
            {
                pendingBookings = await _context.SportsBookings
                    .Include(b => b.ConnectedPlayers)
                    .Where(b => b.Status == BookingStatusPending &&
                                b.InviteExpiresAt.HasValue &&
                                b.InviteExpiresAt.Value <= nowUtc)
                    .ToListAsync();
            }
            catch (Exception ex) when (IsMissingInviteSchemaError(ex))
            {
                await EnsureInviteSchemaAsync();

                pendingBookings = await _context.SportsBookings
                    .Include(b => b.ConnectedPlayers)
                    .Where(b => b.Status == BookingStatusPending &&
                                b.InviteExpiresAt.HasValue &&
                                b.InviteExpiresAt.Value <= nowUtc)
                    .ToListAsync();
            }

            if (!pendingBookings.Any())
            {
                return;
            }

            foreach (var booking in pendingBookings)
            {
                await RejectBookingAsync(booking, "Invite expired after 5 minutes", InviteStatusExpired, nowUtc);

                await _notificationService.NotifyUserAsync(booking.StudentId, new NotificationMessageDto
                {
                    Type = "sports-booking-expired",
                    Title = "Booking invite expired",
                    Message = "Your booking invite was not accepted within 5 minutes. Booking was rejected and points refunded.",
                    Data = new { bookingId = booking.Id }
                });
            }
        }

        private async Task RejectBookingAsync(UniVerse.Api.Models.SportsCity.SportsBooking booking, string reason, string pendingInviteStatus, DateTime nowUtc)
        {
            foreach (var player in booking.ConnectedPlayers.Where(cp => cp.InviteStatus == InviteStatusPending))
            {
                player.InviteStatus = pendingInviteStatus;
                player.RespondedAt = nowUtc;
            }

            booking.Status = BookingStatusRejected;
            booking.RejectionReason = reason;
            booking.RejectedAt = nowUtc;
            booking.UpdatedAt = nowUtc;
            booking.InviteExpiresAt = null;

            await _context.SaveChangesAsync();
            await _facilityPointsService.RefundPointsByFacilityAsync(booking.StudentId, booking.FacilityId, booking.PointsUsed);
        }

        private static bool IsMissingInviteSchemaError(Exception ex)
        {
            return ex.Message.Contains("Unknown column", StringComparison.OrdinalIgnoreCase)
                && (ex.Message.Contains("InviteExpiresAt", StringComparison.OrdinalIgnoreCase)
                    || ex.Message.Contains("InviteStatus", StringComparison.OrdinalIgnoreCase)
                    || ex.Message.Contains("InviteSentAt", StringComparison.OrdinalIgnoreCase)
                    || ex.Message.Contains("RespondedAt", StringComparison.OrdinalIgnoreCase));
        }

        private async Task EnsureInviteSchemaAsync()
        {
            if (_inviteSchemaChecked)
            {
                return;
            }

            _inviteSchemaChecked = true;

            if (_context.Database.IsMySql())
            {
                await ExecuteSchemaStatementSafeAsync(@"
                    CREATE TABLE IF NOT EXISTS `bookingconnectedplayers` (
                        `Id` int NOT NULL AUTO_INCREMENT,
                        `BookingId` int NOT NULL,
                        `PlayerId` int NOT NULL,
                        `CreatedAt` datetime(6) NOT NULL,
                        PRIMARY KEY (`Id`),
                        UNIQUE KEY `IX_bookingconnectedplayers_BookingId_PlayerId` (`BookingId`, `PlayerId`),
                        KEY `IX_bookingconnectedplayers_PlayerId` (`PlayerId`),
                        CONSTRAINT `FK_bookingconnectedplayers_sportsbookings_BookingId` FOREIGN KEY (`BookingId`) REFERENCES `sportsbookings` (`Id`) ON DELETE CASCADE,
                        CONSTRAINT `FK_bookingconnectedplayers_users_PlayerId` FOREIGN KEY (`PlayerId`) REFERENCES `users` (`Id`) ON DELETE RESTRICT
                    );
                ");

                await ExecuteSchemaStatementSafeAsync("ALTER TABLE `sportsbookings` ADD `InviteExpiresAt` datetime(6) NULL;");
                await ExecuteSchemaStatementSafeAsync("ALTER TABLE `bookingconnectedplayers` ADD `InviteStatus` varchar(20) NOT NULL DEFAULT 'Pending';");
                await ExecuteSchemaStatementSafeAsync("ALTER TABLE `bookingconnectedplayers` ADD `InviteSentAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);");
                await ExecuteSchemaStatementSafeAsync("ALTER TABLE `bookingconnectedplayers` ADD `InviteExpiresAt` datetime(6) NULL;");
                await ExecuteSchemaStatementSafeAsync("ALTER TABLE `bookingconnectedplayers` ADD `RespondedAt` datetime(6) NULL;");
            }
            else if (_context.Database.IsNpgsql())
            {
                await ExecuteSchemaStatementSafeAsync(@"
                    CREATE TABLE IF NOT EXISTS ""bookingconnectedplayers"" (
                        ""Id"" integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                        ""BookingId"" integer NOT NULL,
                        ""PlayerId"" integer NOT NULL,
                        ""CreatedAt"" timestamp without time zone NOT NULL,
                        CONSTRAINT ""FK_bookingconnectedplayers_sportsbookings_BookingId"" FOREIGN KEY (""BookingId"") REFERENCES ""sportsbookings"" (""Id"") ON DELETE CASCADE,
                        CONSTRAINT ""FK_bookingconnectedplayers_users_PlayerId"" FOREIGN KEY (""PlayerId"") REFERENCES ""users"" (""Id"") ON DELETE RESTRICT
                    );
                ");

                await ExecuteSchemaStatementSafeAsync(@"ALTER TABLE ""sportsbookings"" ADD COLUMN IF NOT EXISTS ""InviteExpiresAt"" timestamp without time zone NULL;");
                await ExecuteSchemaStatementSafeAsync(@"ALTER TABLE ""bookingconnectedplayers"" ADD COLUMN IF NOT EXISTS ""InviteStatus"" varchar(20) NOT NULL DEFAULT 'Pending';");
                await ExecuteSchemaStatementSafeAsync(@"ALTER TABLE ""bookingconnectedplayers"" ADD COLUMN IF NOT EXISTS ""InviteSentAt"" timestamp without time zone NOT NULL DEFAULT NOW();");
                await ExecuteSchemaStatementSafeAsync(@"ALTER TABLE ""bookingconnectedplayers"" ADD COLUMN IF NOT EXISTS ""InviteExpiresAt"" timestamp without time zone NULL;");
                await ExecuteSchemaStatementSafeAsync(@"ALTER TABLE ""bookingconnectedplayers"" ADD COLUMN IF NOT EXISTS ""RespondedAt"" timestamp without time zone NULL;");
            }
        }

        private async Task ExecuteSchemaStatementSafeAsync(string sql)
        {
            try
            {
                await _context.Database.ExecuteSqlRawAsync(sql);
            }
            catch (Exception ex)
            {
                var message = ex.Message;
                if (message.Contains("Duplicate column name", StringComparison.OrdinalIgnoreCase)
                    || message.Contains("already exists", StringComparison.OrdinalIgnoreCase)
                    || message.Contains("Duplicate key name", StringComparison.OrdinalIgnoreCase))
                {
                    return;
                }

                throw;
            }
        }
    }
}
