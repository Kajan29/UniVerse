using UniVerse.Api.DTOs.SportsCouncil;

namespace UniVerse.Api.Services.SportsCouncil;

public interface ISportsCouncilService
{
    Task<List<UserListDto>> GetUsersAsync();
    Task<DashboardSummaryDto> GetDashboardSummaryAsync();

    Task<TaskDto> CreateTaskAsync(int actorUserId, CreateTaskDto dto);
    Task<List<TaskDto>> GetTasksAsync();
    Task<TaskDto> UpdateTaskStatusAsync(int actorUserId, int taskId, UpdateTaskStatusDto dto);

    Task<PointsLogDto> AddPointsAsync(int actorUserId, AddPointsDto dto);
    Task<UserPointsDto> GetPointsForUserAsync(int userId);

    Task<AttendanceDto> AddAttendanceAsync(int actorUserId, CreateAttendanceDto dto);
    Task<List<AttendanceDto>> GetAttendanceForUserAsync(int userId);

    Task<List<CouncilBookingDto>> GetBookingsAsync();
    Task<string> ApproveBookingAsync(int actorUserId, int bookingId, ApproveCouncilBookingDto dto);

    Task<List<LeaderboardItemDto>> GetLeaderboardAsync();
    Task<DashboardReportDto> GetReportsAsync();
    Task<List<ActivityLogTimelineDto>> GetActivityLogAsync(int count);

    Task<List<TeamListItemDto>> GetTeamsAsync();
    Task<List<EventListItemDto>> GetEventsAsync();

    Task<string> ResolveCouncilRoleAsync(int userId);
}
