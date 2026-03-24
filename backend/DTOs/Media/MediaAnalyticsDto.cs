namespace UniVerse.Api.DTOs.Media;

/// <summary>
/// Overall media statistics
/// </summary>
public class MediaStatsDto
{
    public int TotalImages { get; set; }
    public int TotalPosters { get; set; }
    public int PendingApprovals { get; set; }
    public string StorageUsed { get; set; } = "0 B";
    public int MonthlyUploads { get; set; }
    public int ActiveMembers { get; set; }
}

/// <summary>
/// Upload trend data for charts
/// </summary>
public class UploadTrendDto
{
    public string Date { get; set; } = string.Empty;
    public int Uploads { get; set; }
    public int Posters { get; set; }
}

/// <summary>
/// Category breakdown for pie chart
/// </summary>
public class CategoryBreakdownDto
{
    public string Name { get; set; } = string.Empty;
    public int Value { get; set; }
}

/// <summary>
/// Media club member analytics
/// </summary>
public class MediaMemberDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Avatar { get; set; } = string.Empty;
    public string Role { get; set; } = "Member";
    public int UploadCount { get; set; }
    public int PostersCreated { get; set; }
    public string LastActive { get; set; } = string.Empty;
    public string JoinedAt { get; set; } = string.Empty;
}

/// <summary>
/// Recent activity item
/// </summary>
public class ActivityItemDto
{
    public int Id { get; set; }
    public string Type { get; set; } = "upload"; // upload, poster, hero, approval
    public string Message { get; set; } = string.Empty;
    public string User { get; set; } = string.Empty;
    public string Time { get; set; } = string.Empty;
    public string Avatar { get; set; } = string.Empty;
}

/// <summary>
/// Complete analytics response
/// </summary>
public class MediaAnalyticsResponseDto
{
    public MediaStatsDto Stats { get; set; } = new();
    public List<UploadTrendDto> UploadTrend { get; set; } = new();
    public List<CategoryBreakdownDto> CategoryBreakdown { get; set; } = new();
    public List<MediaMemberDto> TopContributors { get; set; } = new();
    public List<MediaMemberDto> Members { get; set; } = new();
    public List<ActivityItemDto> RecentActivity { get; set; } = new();
}
