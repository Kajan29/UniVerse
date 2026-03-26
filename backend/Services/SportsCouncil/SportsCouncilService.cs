using UniVerse.Api.DTOs.SportsCouncil;
using UniVerse.Api.Models;
using UniVerse.Api.Models.SportsCouncil;
using UniVerse.Api.Repositories.SportsCouncil;

namespace UniVerse.Api.Services.SportsCouncil;

public class SportsCouncilService : ISportsCouncilService
{
    private readonly ISportsCouncilRepository _repository;

    public SportsCouncilService(ISportsCouncilRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<UserListDto>> GetUsersAsync()
    {
        var users = await _repository.GetUsersAsync();
        return users.Select(u => new UserListDto
        {
            Id = u.Id,
            Name = $"{u.FirstName} {u.LastName}",
            Email = u.Email,
            Role = ResolveCouncilRole(u)
        }).ToList();
    }

    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync()
    {
        var usersCount = await _repository.GetUsersCountAsync();
        var bookingSummary = await _repository.GetBookingSummaryAsync();

        return new DashboardSummaryDto
        {
            TotalBookings = bookingSummary.TotalBookings,
            PendingApprovals = bookingSummary.PendingApprovals,
            ActiveMembers = usersCount,
            TotalRevenue = bookingSummary.TotalRevenue
        };
    }

    public async Task<TaskDto> CreateTaskAsync(int actorUserId, CreateTaskDto dto)
    {
        await EnsureRoleAsync(actorUserId, "President");

        var assignee = await _repository.GetUserByIdAsync(dto.AssignedTo)
            ?? throw new InvalidOperationException("Assigned user not found.");

        var task = await _repository.CreateTaskAsync(new CouncilTask
        {
            Title = dto.Title,
            Description = dto.Description,
            AssignedTo = dto.AssignedTo,
            Deadline = dto.Deadline,
            Status = "Pending",
            CreatedBy = actorUserId
        });

        await AddActivityLogAsync(actorUserId, "TaskCreated", $"Task '{task.Title}' assigned to user {assignee.Id}.");

        return new TaskDto
        {
            Id = task.Id,
            Title = task.Title,
            Description = task.Description,
            AssignedTo = task.AssignedTo,
            AssignedToName = $"{assignee.FirstName} {assignee.LastName}",
            Deadline = task.Deadline,
            Status = task.Status
        };
    }

    public async Task<List<TaskDto>> GetTasksAsync()
    {
        var tasks = await _repository.GetTasksAsync();
        var users = await _repository.GetUsersAsync();

        return tasks.Select(task =>
        {
            var assigned = users.FirstOrDefault(u => u.Id == task.AssignedTo);
            return new TaskDto
            {
                Id = task.Id,
                Title = task.Title,
                Description = task.Description,
                AssignedTo = task.AssignedTo,
                AssignedToName = assigned != null ? $"{assigned.FirstName} {assigned.LastName}" : "Unknown",
                Deadline = task.Deadline,
                Status = task.Status
            };
        }).ToList();
    }

    public async Task<TaskDto> UpdateTaskStatusAsync(int actorUserId, int taskId, UpdateTaskStatusDto dto)
    {
        var role = await ResolveCouncilRoleAsync(actorUserId);
        var task = await _repository.GetTaskByIdAsync(taskId)
            ?? throw new InvalidOperationException("Task not found.");

        var canUpdate = task.AssignedTo == actorUserId
                        || role == "President";
        if (!canUpdate)
        {
            throw new UnauthorizedAccessException("You do not have permission to update this task.");
        }

        var previous = task.Status;
        task.Status = dto.Status;
        await _repository.UpdateTaskAsync(task);

        var assigned = await _repository.GetUserByIdAsync(task.AssignedTo);

        if (previous != "Completed" && dto.Status == "Completed")
        {
            await _repository.AddPointsAsync(new PointsLogRecord
            {
                UserId = task.AssignedTo,
                Points = 10,
                Reason = $"Task completion: {task.Title}",
                CreatedBy = actorUserId,
                CreatedAt = DateTime.UtcNow
            });

            await AddActivityLogAsync(actorUserId, "TaskCompleted", $"Task '{task.Title}' completed. +10 points awarded.");
        }
        else
        {
            await AddActivityLogAsync(actorUserId, "TaskStatusUpdated", $"Task '{task.Title}' status changed to {dto.Status}.");
        }

        return new TaskDto
        {
            Id = task.Id,
            Title = task.Title,
            Description = task.Description,
            AssignedTo = task.AssignedTo,
            AssignedToName = assigned != null ? $"{assigned.FirstName} {assigned.LastName}" : "Unknown",
            Deadline = task.Deadline,
            Status = task.Status
        };
    }

    public async Task<PointsLogDto> AddPointsAsync(int actorUserId, AddPointsDto dto)
    {
        await EnsureRoleAsync(actorUserId, "President");

        var user = await _repository.GetUserByIdAsync(dto.UserId)
            ?? throw new InvalidOperationException("Target user not found.");

        var log = await _repository.AddPointsAsync(new PointsLogRecord
        {
            UserId = dto.UserId,
            Points = dto.Points,
            Reason = dto.Reason,
            CreatedBy = actorUserId,
            CreatedAt = DateTime.UtcNow
        });

        await AddActivityLogAsync(actorUserId, "PointsUpdated", $"{dto.Points:+#;-#;0} points for user {dto.UserId}. Reason: {dto.Reason}");

        return new PointsLogDto
        {
            Id = log.Id,
            UserId = log.UserId,
            UserName = $"{user.FirstName} {user.LastName}",
            Points = log.Points,
            Reason = log.Reason,
            CreatedBy = log.CreatedBy,
            CreatedAt = log.CreatedAt
        };
    }

    public async Task<UserPointsDto> GetPointsForUserAsync(int userId)
    {
        var user = await _repository.GetUserByIdAsync(userId);
        var admin = user == null ? await _repository.GetAdminByIdAsync(userId) : null;

        var displayName = user != null
            ? $"{user.FirstName} {user.LastName}"
            : admin != null
                ? $"{admin.FirstName} {admin.LastName}"
                : $"User {userId}";

        var logs = await _repository.GetPointsByUserAsync(userId);

        return new UserPointsDto
        {
            UserId = userId,
            UserName = displayName,
            TotalPoints = logs.Sum(l => l.Points),
            Logs = logs.Select(l => new PointsLogDto
            {
                Id = l.Id,
                UserId = l.UserId,
                UserName = displayName,
                Points = l.Points,
                Reason = l.Reason,
                CreatedBy = l.CreatedBy,
                CreatedAt = l.CreatedAt
            }).ToList()
        };
    }

    public async Task<AttendanceDto> AddAttendanceAsync(int actorUserId, CreateAttendanceDto dto)
    {
        await EnsureRoleAsync(actorUserId, "President", "Secretary");

        if (await _repository.AttendanceExistsAsync(dto.UserId, dto.Date))
        {
            throw new InvalidOperationException("Attendance already recorded for this date.");
        }

        var user = await _repository.GetUserByIdAsync(dto.UserId)
            ?? throw new InvalidOperationException("User not found.");

        var attendance = await _repository.AddAttendanceAsync(new AttendanceRecord
        {
            UserId = dto.UserId,
            Date = dto.Date,
            Status = dto.Status,
            RecordedBy = actorUserId,
            CreatedAt = DateTime.UtcNow
        });

        var pointsImpact = dto.Status switch
        {
            "ON_TIME" => 2,
            "LATE" => -1,
            "ABSENT" => -3,
            _ => 0
        };

        await _repository.AddPointsAsync(new PointsLogRecord
        {
            UserId = dto.UserId,
            Points = pointsImpact,
            Reason = $"Attendance: {dto.Status}",
            CreatedBy = actorUserId,
            CreatedAt = DateTime.UtcNow
        });

        await AddActivityLogAsync(actorUserId, "AttendanceRecorded", $"Attendance {dto.Status} recorded for user {dto.UserId}. Points impact {pointsImpact:+#;-#;0}.");

        return new AttendanceDto
        {
            Id = attendance.Id,
            UserId = attendance.UserId,
            UserName = $"{user.FirstName} {user.LastName}",
            Date = attendance.Date,
            Status = attendance.Status,
            PointsImpact = pointsImpact
        };
    }

    public async Task<List<AttendanceDto>> GetAttendanceForUserAsync(int userId)
    {
        var user = await _repository.GetUserByIdAsync(userId)
            ?? throw new InvalidOperationException("User not found.");

        var rows = await _repository.GetAttendanceByUserAsync(userId);

        return rows.Select(r => new AttendanceDto
        {
            Id = r.Id,
            UserId = r.UserId,
            UserName = $"{user.FirstName} {user.LastName}",
            Date = r.Date,
            Status = r.Status,
            PointsImpact = r.Status switch
            {
                "ON_TIME" => 2,
                "LATE" => -1,
                "ABSENT" => -3,
                _ => 0
            }
        }).ToList();
    }

    public async Task<List<CouncilBookingDto>> GetBookingsAsync()
    {
        var bookings = await _repository.GetBookingsAsync();

        return bookings.Select(b => new CouncilBookingDto
        {
            Id = b.Id,
            Date = b.BookingDate,
            Sport = b.Facility?.SportType ?? "Unknown",
            Requester = b.Student != null ? $"{b.Student.FirstName} {b.Student.LastName}" : "Unknown",
            Venue = b.Facility?.Name ?? "Unknown",
            BookedHours = CalculateBookedHours(b.StartTime, b.EndTime),
            Amount = b.TotalAmount,
            Description = string.IsNullOrWhiteSpace(b.Purpose) ? "Sports booking" : b.Purpose,
            Status = b.Status switch
            {
                "Pending" => "Approved",
                "Confirmed" => "Approved",
                "Approved" => "Approved",
                "Cancelled" => "Rejected",
                "Rejected" => "Rejected",
                _ => b.Status
            }
        }).ToList();
    }

    private static decimal CalculateBookedHours(TimeSpan start, TimeSpan end)
    {
        var duration = end - start;
        if (duration.TotalMinutes < 0)
        {
            duration = duration.Add(TimeSpan.FromHours(24));
        }

        return Math.Round((decimal)duration.TotalHours, 2, MidpointRounding.AwayFromZero);
    }

    public async Task<string> ApproveBookingAsync(int actorUserId, int bookingId, ApproveCouncilBookingDto dto)
    {
        await EnsureRoleAsync(actorUserId, "President");

        var booking = await _repository.GetBookingByIdAsync(bookingId)
            ?? throw new InvalidOperationException("Booking not found.");

        if (booking.Status != "Pending")
        {
            throw new InvalidOperationException("Only pending bookings can be approved/rejected.");
        }

        if (dto.Approve)
        {
            booking.Status = "Confirmed";
            booking.ApprovedAt = DateTime.UtcNow;
            var admin = await _repository.GetAdminByIdAsync(actorUserId);
            booking.ApprovedByAdminId = admin?.Id;
        }
        else
        {
            booking.Status = "Cancelled";
            booking.CancellationReason = string.IsNullOrWhiteSpace(dto.Remarks) ? "Rejected by council" : dto.Remarks;
            booking.CancelledAt = DateTime.UtcNow;
        }

        await _repository.UpdateBookingAsync(booking);
        await AddActivityLogAsync(actorUserId, "BookingReviewed", $"Booking {booking.Id} {(dto.Approve ? "approved" : "rejected")}. Reason: {dto.Remarks ?? "N/A"}");

        return dto.Approve ? "Booking approved successfully." : "Booking rejected successfully.";
    }

    public async Task<List<LeaderboardItemDto>> GetLeaderboardAsync()
    {
        var users = await _repository.GetUsersAsync();
        var points = await _repository.GetAllPointsAsync();

        return points
            .GroupBy(p => p.UserId)
            .Select(g => new
            {
                UserId = g.Key,
                Points = g.Sum(x => x.Points)
            })
            .Join(users, p => p.UserId, u => u.Id, (p, u) => new LeaderboardItemDto
            {
                UserId = u.Id,
                Name = $"{u.FirstName} {u.LastName}",
                Role = ResolveCouncilRole(u),
                Points = p.Points
            })
            .OrderByDescending(x => x.Points)
            .ToList();
    }

    public async Task<DashboardReportDto> GetReportsAsync()
    {
        return new DashboardReportDto
        {
            BookingTrends = await _repository.GetBookingTrendsAsync()
        };
    }

    public async Task<List<ActivityLogTimelineDto>> GetActivityLogAsync(int count)
    {
        var logs = await _repository.GetActivityLogsAsync(count);

        return logs.Select(log => new ActivityLogTimelineDto
        {
            Id = log.Id,
            UserId = log.PerformedByUserId,
            Action = log.Action,
            Description = log.Details ?? string.Empty,
            Timestamp = log.CreatedAt
        }).ToList();
    }

    public async Task<List<TeamListItemDto>> GetTeamsAsync()
    {
        var teams = await _repository.GetTeamsAsync();

        return teams.Select(t => new TeamListItemDto
        {
            Id = t.Id,
            Team = t.Name,
            Captain = t.Players?.FirstOrDefault(p => p.Role.ToLower().Contains("captain"))?.FullName ?? "Not Assigned",
            Players = t.Players?.Count ?? 0,
            TeamPoints = t.Players?.Sum(p => p.Points) ?? 0
        }).ToList();
    }

    public async Task<List<EventListItemDto>> GetEventsAsync()
    {
        var eventsData = await _repository.GetEventsAsync();
        var participants = await _repository.GetEventParticipantsAsync();

        return eventsData.Select(e => new EventListItemDto
        {
            Id = e.Id,
            Name = e.Name,
            Date = e.Date,
            Location = e.Location,
            Participants = participants.Count(p => p.EventId == e.Id)
        }).ToList();
    }

    public async Task<string> ResolveCouncilRoleAsync(int userId)
    {
        var user = await _repository.GetUserByIdAsync(userId);
        if (user != null)
        {
            return ResolveCouncilRole(user);
        }

        var admin = await _repository.GetAdminByIdAsync(userId);
        if (admin != null)
        {
            return "President";
        }

        throw new InvalidOperationException("User not found.");
    }

    private async Task AddActivityLogAsync(int actorUserId, string action, string description)
    {
        await _repository.AddActivityLogAsync(new ActivityLog
        {
            PerformedByUserId = actorUserId,
            PerformedByUserType = "User",
            Action = action,
            EntityType = "SportsCouncil",
            Details = description,
            CreatedAt = DateTime.UtcNow
        });
    }

    private static string ResolveCouncilRole(UniVerse.Api.Models.Authentication.User user)
    {
        if (string.Equals(user.Role, "admin", StringComparison.OrdinalIgnoreCase)
            || string.Equals(user.Role, "superadmin", StringComparison.OrdinalIgnoreCase))
        {
            return "President";
        }

        var sportsMembership = user.ClubMemberships.FirstOrDefault(m =>
            m.IsActive && NormalizeText(m.ClubType).Contains("sportsclub"));

        if (sportsMembership == null)
        {
            throw new UnauthorizedAccessException("Sports council access requires an active SportsClub membership.");
        }

        var position = NormalizeText(sportsMembership?.Position ?? string.Empty);

        if (position.Contains("president") && !position.Contains("vice")) return "President";
        if (position.Contains("secretary")) return "Secretary";
        if (position.Contains("treasurer")) return "Treasurer";

        return "Council Member";
    }

    private async Task EnsureRoleAsync(int actorUserId, params string[] allowedRoles)
    {
        var role = await ResolveCouncilRoleAsync(actorUserId);
        if (!allowedRoles.Contains(role, StringComparer.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have permission to perform this action.");
        }
    }

    private static string NormalizeText(string text)
        => text.Replace(" ", string.Empty).Replace("_", string.Empty).ToLowerInvariant();
}
