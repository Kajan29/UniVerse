using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.SportsHub;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Models.SportsHub;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.SportsHub;

public class SportsHubService : ISportsHubService
{
    private readonly AppDbContext _context;

    private sealed class SimpleUserLookup
    {
        public int Id { get; set; }
        public string? FullName { get; set; }
        public string? Username { get; set; }
    }

    private static readonly Dictionary<string, string> SportIcons = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Cricket"] = "🏏",
        ["Football"] = "⚽",
        ["Basketball"] = "🏀",
        ["Volleyball"] = "🏐",
        ["Badminton"] = "🏸",
        ["Swimming"] = "🏊"
    };

    public SportsHubService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<SportCardDto>> GetSportsAsync()
    {
        return await _context.Sports
            .AsNoTracking()
            .Select(s => new SportCardDto
            {
                Id = s.Id,
                Name = s.Name,
                Icon = ResolveIcon(s.Name),
                TotalMatchesPlayed = _context.SportMatches.Count(m => m.SportId == s.Id)
            })
            .OrderBy(s => s.Name)
            .ToListAsync();
    }

    public async Task<SportDetailsDto?> GetSportDetailsAsync(int sportId)
    {
        var sport = await _context.Sports.AsNoTracking().FirstOrDefaultAsync(s => s.Id == sportId);
        if (sport == null)
        {
            return null;
        }

        var teamManagementTeams = await GetTeamManagementTeamsForSportAsync(sport.Name);
        if (teamManagementTeams.Count > 0)
        {
            var tmTeamIds = teamManagementTeams.Select(t => t.Id).ToList();
            var coachRole = TeamManagementRoles.Coach.ToLower();

            var memberships = await _context.TeamManagementMemberships
                .AsNoTracking()
                .Where(m => tmTeamIds.Contains(m.TeamId) && m.IsActive && m.Role.ToLower() != coachRole)
                .ToListAsync();

            var userIds = memberships.Select(m => m.UserId).Distinct().ToList();
            var users = await _context.Users
                .AsNoTracking()
                .Where(u => userIds.Contains(u.Id))
                .Select(u => new SimpleUserLookup
                {
                    Id = u.Id,
                    FullName = (u.FirstName + " " + u.LastName).Trim(),
                    Username = u.Username
                })
                .ToListAsync();

            var tmMatches = await _context.TeamMatches
                .AsNoTracking()
                .Where(m => tmTeamIds.Contains(m.TeamId))
                .OrderByDescending(m => m.MatchDate)
                .ToListAsync();

            var usersById = users.ToDictionary(u => u.Id);
            var membershipsByTeam = memberships
                .GroupBy(m => m.TeamId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var tmTeams = BuildTeamManagementSummaries(teamManagementTeams, membershipsByTeam, usersById)
                .Select(team =>
                {
                    team.MatchesPlayed = tmMatches.Count(match => match.TeamId == team.TeamId);
                    return team;
                })
                .ToList();

            var tmTopPerformers = await _context.TeamPoints
                .AsNoTracking()
                .Where(p => tmTeamIds.Contains(p.TeamId))
                .OrderByDescending(p => p.Points)
                .Take(6)
                .Join(
                    _context.Users.AsNoTracking(),
                    point => point.UserId,
                    user => user.Id,
                    (point, user) => new TopPerformerDto
                    {
                        StatType = "team_points",
                        PlayerId = user.Id,
                        PlayerName = ResolveDisplayName((user.FirstName + " " + user.LastName).Trim(), user.Username, user.Id),
                        Value = point.Points
                    })
                .ToListAsync();

            var tmMatchItems = tmMatches.Select(match =>
            {
                var team = teamManagementTeams.First(t => t.Id == match.TeamId);
                var teamMembers = membershipsByTeam.GetValueOrDefault(team.Id, []);
                var captainMembership = teamMembers.FirstOrDefault(m => m.Role == TeamManagementRoles.Captain)
                    ?? teamMembers.FirstOrDefault(m => m.UserId == team.CaptainUserId);
                var captainName = captainMembership != null && usersById.TryGetValue(captainMembership.UserId, out var captainUser)
                    ? ResolveDisplayName(captainUser.FullName, captainUser.Username, captainMembership.UserId)
                    : "TBD";

                return new MatchListItemDto
                {
                    Id = match.Id,
                    TeamAName = team.Name,
                    TeamBName = match.Opponent,
                    TeamACaptain = captainName,
                    TeamBCaptain = "External Team",
                    TeamAScore = "Not recorded",
                    TeamBScore = "Not recorded",
                    MatchDate = match.MatchDate,
                    Venue = null,
                    Winner = null,
                    DurationLabel = "Not recorded",
                    HasDetails = false,
                    Participants = teamMembers
                        .Select(member =>
                        {
                            usersById.TryGetValue(member.UserId, out var user);
                            return new MatchParticipantDto
                            {
                                PlayerId = member.UserId,
                                PlayerName = ResolveDisplayName(user?.FullName, user?.Username, member.UserId),
                                TeamId = team.Id,
                                TeamName = team.Name,
                                Role = member.Role
                            };
                        })
                        .OrderByDescending(player => player.Role.Equals(TeamManagementRoles.Captain, StringComparison.OrdinalIgnoreCase))
                        .ThenBy(player => player.PlayerName)
                        .ToList()
                };
            }).ToList();

            return new SportDetailsDto
            {
                SportId = sport.Id,
                SportName = sport.Name,
                Icon = ResolveIcon(sport.Name),
                TotalMatchesPlayed = tmMatches.Count,
                TotalTeams = tmTeams.Count,
                TotalStudents = tmTeams.Sum(team => team.MemberCount),
                Matches = tmMatchItems,
                Teams = tmTeams,
                TopPerformers = tmTopPerformers
            };
        }

        var sportMatches = await _context.SportMatches
            .AsNoTracking()
            .Include(m => m.TeamA)
            .Include(m => m.TeamB)
            .Include(m => m.WinnerTeam)
            .Where(m => m.SportId == sportId)
            .OrderByDescending(m => m.MatchDate)
            .ToListAsync();

        var sportTeamIds = sportMatches
            .SelectMany(m => new[] { m.TeamAId, m.TeamBId })
            .Distinct()
            .ToList();

        var captains = await BuildCaptainLookupAsync(sportTeamIds);

        var matchIds = sportMatches.Select(m => m.Id).ToList();
        var participantsByMatch = await _context.PlayerStats
            .AsNoTracking()
            .Include(ps => ps.Player)
            .ThenInclude(player => player!.Team)
            .Where(ps => matchIds.Contains(ps.MatchId) && ps.Player != null)
            .GroupBy(ps => ps.MatchId)
            .Select(g => new
            {
                MatchId = g.Key,
                Players = g
                    .Select(x => x.Player!)
                    .Distinct()
                    .OrderBy(x => x.FullName)
                    .Select(x => new MatchParticipantDto
                    {
                        PlayerId = x.Id,
                        PlayerName = x.FullName,
                        TeamId = x.TeamId,
                        TeamName = x.Team != null ? x.Team.Name : "Team",
                        Role = x.Role
                    })
                    .ToList()
            })
            .ToDictionaryAsync(x => x.MatchId, x => x.Players);

        var teams = await GetTeamsBySportAsync(sportId);

        var topPerformerRows = await _context.PlayerStats
            .AsNoTracking()
            .Include(ps => ps.Player)
            .Where(ps => matchIds.Contains(ps.MatchId))
            .ToListAsync();

        var topPerformers = topPerformerRows
            .Where(ps => ps.Player != null)
            .GroupBy(ps => ps.StatType)
            .Select(g => g.OrderByDescending(x => x.Value).First())
            .Select(ps => new TopPerformerDto
            {
                StatType = ps.StatType,
                PlayerId = ps.PlayerId,
                PlayerName = ps.Player!.FullName,
                Value = ps.Value
            })
            .OrderBy(tp => tp.StatType)
            .ToList();

        return new SportDetailsDto
        {
            SportId = sport.Id,
            SportName = sport.Name,
            Icon = ResolveIcon(sport.Name),
            TotalMatchesPlayed = sportMatches.Count,
            TotalTeams = teams.Count,
            TotalStudents = teams.Sum(team => team.MemberCount),
            Matches = sportMatches.Select(m => ToMatchListItem(m, captains, participantsByMatch)).ToList(),
            Teams = teams,
            TopPerformers = topPerformers
        };
    }

    public async Task<MatchDetailsDto?> GetMatchDetailsAsync(int matchId)
    {
        var match = await _context.SportMatches
            .AsNoTracking()
            .Include(m => m.Sport)
            .Include(m => m.TeamA)
            .Include(m => m.TeamB)
            .Include(m => m.WinnerTeam)
            .FirstOrDefaultAsync(m => m.Id == matchId);

        if (match == null || match.TeamA == null || match.TeamB == null || match.Sport == null)
        {
            return null;
        }

        var statRows = await _context.PlayerStats
            .AsNoTracking()
            .Include(ps => ps.Player)
            .ThenInclude(p => p!.Team)
            .Where(ps => ps.MatchId == matchId)
            .OrderBy(ps => ps.PlayerId)
            .ToListAsync();

        var playerPerformances = statRows
            .Where(ps => ps.Player != null && ps.Player.Team != null)
            .GroupBy(ps => ps.PlayerId)
            .Select(g =>
            {
                var first = g.First();
                var player = first.Player!;
                return new PlayerPerformanceDto
                {
                    PlayerId = player.Id,
                    PlayerName = player.FullName,
                    TeamId = player.TeamId,
                    TeamName = player.Team!.Name,
                    Role = player.Role,
                    Stats = g
                        .OrderBy(x => x.StatType)
                        .Select(x => new StatEntryDto { StatType = x.StatType, Value = x.Value })
                        .ToList()
                };
            })
            .ToList();

        var captains = await BuildCaptainLookupAsync(new[] { match.TeamAId, match.TeamBId });

        return new MatchDetailsDto
        {
            MatchId = match.Id,
            SportId = match.SportId,
            SportName = match.Sport.Name,
            TeamAName = match.TeamA.Name,
            TeamBName = match.TeamB.Name,
            TeamACaptain = captains.GetValueOrDefault(match.TeamAId, "TBD"),
            TeamBCaptain = captains.GetValueOrDefault(match.TeamBId, "TBD"),
            TeamAScore = match.TeamAScore,
            TeamBScore = match.TeamBScore,
            MatchDate = match.MatchDate,
            Venue = match.Venue,
            Winner = match.WinnerTeam?.Name,
            DurationLabel = ResolveDurationLabel(match.MatchDate, null),
            PlayerPerformances = playerPerformances
        };
    }

    public async Task<List<TeamSummaryDto>> GetTeamsBySportAsync(int sportId)
    {
        var sportName = await _context.Sports
            .AsNoTracking()
            .Where(s => s.Id == sportId)
            .Select(s => s.Name)
            .FirstOrDefaultAsync();

        if (!string.IsNullOrWhiteSpace(sportName))
        {
            var teamManagementTeams = await _context.TeamManagementTeams
                .AsNoTracking()
                .Where(t => NormalizeSportName(t.SportType) == NormalizeSportName(sportName))
                .OrderBy(t => t.Name)
                .ToListAsync();

            if (teamManagementTeams.Count > 0)
            {
                var tmTeamIds = teamManagementTeams.Select(t => t.Id).ToList();
                var coachRole = TeamManagementRoles.Coach.ToLower();

                var memberships = await _context.TeamManagementMemberships
                    .AsNoTracking()
                    .Where(m => tmTeamIds.Contains(m.TeamId) && m.IsActive && m.Role.ToLower() != coachRole)
                    .ToListAsync();

                var userIds = memberships.Select(m => m.UserId).Distinct().ToList();
                var users = await _context.Users
                    .AsNoTracking()
                    .Where(u => userIds.Contains(u.Id))
                    .Select(u => new SimpleUserLookup
                    {
                        Id = u.Id,
                        FullName = (u.FirstName + " " + u.LastName).Trim(),
                        Username = u.Username
                    })
                    .ToListAsync();

                var scheduledMatches = await _context.TeamMatches
                    .AsNoTracking()
                    .Where(m => tmTeamIds.Contains(m.TeamId))
                    .ToListAsync();

                var usersById = users.ToDictionary(u => u.Id);
                var membershipsByTeam = memberships
                    .GroupBy(m => m.TeamId)
                    .ToDictionary(g => g.Key, g => g.ToList());

                return teamManagementTeams.Select(team =>
                {
                    var teamMembers = membershipsByTeam.GetValueOrDefault(team.Id, []);
                    var captainMembership = teamMembers.FirstOrDefault(m => m.Role == TeamManagementRoles.Captain)
                        ?? teamMembers.FirstOrDefault(m => m.UserId == team.CaptainUserId);

                    var captainName = captainMembership != null && usersById.TryGetValue(captainMembership.UserId, out var captainUser)
                        ? ResolveDisplayName(captainUser.FullName, captainUser.Username, captainMembership.UserId)
                        : "TBD";

                    return new TeamSummaryDto
                    {
                        TeamId = team.Id,
                        TeamName = team.Name,
                        CaptainName = captainName,
                        MemberCount = teamMembers.Count(),
                        MatchesPlayed = scheduledMatches.Count(m => m.TeamId == team.Id),
                        Wins = 0,
                        Losses = 0,
                        Members = teamMembers
                            .Select(member =>
                            {
                                usersById.TryGetValue(member.UserId, out var user);
                                return new TeamMemberPreviewDto
                                {
                                    PlayerId = member.UserId,
                                    PlayerName = ResolveDisplayName(user?.FullName, user?.Username, member.UserId),
                                    Role = member.Role
                                };
                            })
                            .OrderByDescending(member => member.Role.Equals(TeamManagementRoles.Captain, StringComparison.OrdinalIgnoreCase))
                            .ThenBy(member => member.PlayerName)
                            .ToList()
                    };
                }).ToList();
            }
        }

        var teams = await _context.Teams
            .AsNoTracking()
            .Where(t => t.SportId == sportId)
            .OrderBy(t => t.Name)
            .ToListAsync();

        var teamIds = teams.Select(t => t.Id).ToList();
        var players = await _context.Players
            .AsNoTracking()
            .Where(p => teamIds.Contains(p.TeamId))
            .ToListAsync();

        var playersByTeam = players
            .GroupBy(p => p.TeamId)
            .ToDictionary(g => g.Key, g => g.OrderBy(p => p.FullName).ToList());

        var matches = await _context.SportMatches
            .AsNoTracking()
            .Where(m => m.SportId == sportId)
            .ToListAsync();

        return teams.Select(team =>
        {
            var matchesPlayed = matches.Count(m => m.TeamAId == team.Id || m.TeamBId == team.Id);
            var wins = matches.Count(m => m.WinnerTeamId == team.Id);
            var teamPlayers = playersByTeam.GetValueOrDefault(team.Id, []);
            var captain = teamPlayers.FirstOrDefault(p => IsCaptainRole(p.Role))?.FullName
                ?? teamPlayers.FirstOrDefault()?.FullName
                ?? "TBD";

            return new TeamSummaryDto
            {
                TeamId = team.Id,
                TeamName = team.Name,
                CaptainName = captain,
                MemberCount = teamPlayers.Count,
                MatchesPlayed = matchesPlayed,
                Wins = wins,
                Losses = Math.Max(0, matchesPlayed - wins),
                Members = teamPlayers
                    .Select(player => new TeamMemberPreviewDto
                    {
                        PlayerId = player.Id,
                        PlayerName = player.FullName,
                        Role = player.Role
                    })
                    .ToList()
            };
        }).ToList();
    }

    public async Task<TeamDetailsDto?> GetTeamDetailsAsync(int teamId)
    {
        var teamManagementTeam = await _context.TeamManagementTeams
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == teamId);

        if (teamManagementTeam != null)
        {
            var coachRole = TeamManagementRoles.Coach.ToLower();
            var memberships = await _context.TeamManagementMemberships
                .AsNoTracking()
                .Where(m => m.TeamId == teamId && m.IsActive && m.Role.ToLower() != coachRole)
                .ToListAsync();

            var userIds = memberships.Select(m => m.UserId).Distinct().ToList();
                var users = await _context.Users
                    .AsNoTracking()
                    .Where(u => userIds.Contains(u.Id))
                    .Select(u => new SimpleUserLookup
                    {
                        Id = u.Id,
                        FullName = (u.FirstName + " " + u.LastName).Trim(),
                        Username = u.Username
                    })
                    .ToListAsync();

            var points = await _context.TeamPoints
                .AsNoTracking()
                .Where(p => p.TeamId == teamId)
                .ToListAsync();

            var tmTeamMatches = await _context.TeamMatches
                .AsNoTracking()
                .Where(m => m.TeamId == teamId)
                .OrderByDescending(m => m.MatchDate)
                .ToListAsync();

            var usersById = users.ToDictionary(u => u.Id);
            var captainMembership = memberships.FirstOrDefault(m => m.Role == TeamManagementRoles.Captain)
                ?? memberships.FirstOrDefault(m => m.UserId == teamManagementTeam.CaptainUserId);

            var tmMembers = memberships
                .Select(member =>
                {
                    usersById.TryGetValue(member.UserId, out var user);
                    return new TeamPlayerDto
                    {
                        PlayerId = member.UserId,
                        PlayerName = ResolveDisplayName(user?.FullName, user?.Username, member.UserId),
                        Role = member.Role,
                        MatchesPlayed = tmTeamMatches.Count,
                        LastPlayedAt = tmTeamMatches.OrderByDescending(match => match.MatchDate).Select(match => (DateTime?)match.MatchDate).FirstOrDefault(),
                        AggregatedStats = points
                            .Where(point => point.UserId == member.UserId)
                            .Select(point => new StatEntryDto
                            {
                                StatType = "team_points",
                                Value = point.Points
                            })
                            .ToList()
                    };
                })
                .OrderByDescending(member => member.Role.Equals(TeamManagementRoles.Captain, StringComparison.OrdinalIgnoreCase))
                .ThenBy(member => member.PlayerName)
                .ToList();

            var tmCaptainName = captainMembership != null && usersById.TryGetValue(captainMembership.UserId, out var captainUser)
                ? ResolveDisplayName(captainUser.FullName, captainUser.Username, captainMembership.UserId)
                : "TBD";

            return new TeamDetailsDto
            {
                TeamId = teamManagementTeam.Id,
                SportId = 0,
                SportName = teamManagementTeam.SportType,
                TeamName = teamManagementTeam.Name,
                CaptainName = tmCaptainName,
                MatchesPlayed = tmTeamMatches.Count,
                Wins = 0,
                Losses = 0,
                TotalMembers = tmMembers.Count,
                Members = tmMembers,
                MatchHistory = tmTeamMatches.Select(match => new TeamMatchHistoryDto
                {
                    MatchId = match.Id,
                    Opponent = match.Opponent,
                    TeamScore = "Not recorded",
                    OpponentScore = "Not recorded",
                    MatchDate = match.MatchDate,
                    Venue = null,
                    Result = match.Status,
                    HasDetails = false
                }).ToList()
            };
        }

        var team = await _context.Teams
            .AsNoTracking()
            .Include(t => t.Sport)
            .Include(t => t.Players)
            .FirstOrDefaultAsync(t => t.Id == teamId);

        if (team == null || team.Sport == null)
        {
            return null;
        }

        var teamMatches = await _context.SportMatches
            .AsNoTracking()
            .Include(m => m.TeamA)
            .Include(m => m.TeamB)
            .Where(m => m.TeamAId == teamId || m.TeamBId == teamId)
            .OrderByDescending(m => m.MatchDate)
            .ToListAsync();

        var playerIds = team.Players?.Select(p => p.Id).ToList() ?? [];
        var stats = await _context.PlayerStats
            .AsNoTracking()
            .Include(ps => ps.Match)
            .Where(ps => playerIds.Contains(ps.PlayerId))
            .ToListAsync();

        var members = (team.Players ?? [])
            .OrderBy(p => p.FullName)
            .Select(player => new TeamPlayerDto
            {
                PlayerId = player.Id,
                PlayerName = player.FullName,
                Role = player.Role,
                MatchesPlayed = stats
                    .Where(ps => ps.PlayerId == player.Id)
                    .Select(ps => ps.MatchId)
                    .Distinct()
                    .Count(),
                LastPlayedAt = stats
                    .Where(ps => ps.PlayerId == player.Id && ps.Match != null)
                    .OrderByDescending(ps => ps.Match!.MatchDate)
                    .Select(ps => (DateTime?)ps.Match!.MatchDate)
                    .FirstOrDefault(),
                AggregatedStats = stats
                    .Where(ps => ps.PlayerId == player.Id)
                    .GroupBy(ps => ps.StatType)
                    .Select(g => new StatEntryDto { StatType = g.Key, Value = g.Sum(x => x.Value) })
                    .OrderBy(x => x.StatType)
                    .ToList()
            })
            .ToList();

        var captainName = (team.Players ?? [])
            .FirstOrDefault(p => IsCaptainRole(p.Role))?.FullName
            ?? (team.Players ?? []).FirstOrDefault()?.FullName
            ?? "TBD";

        var matchHistory = teamMatches.Select(match =>
        {
            var isTeamA = match.TeamAId == teamId;
            var teamScore = isTeamA ? match.TeamAScore : match.TeamBScore;
            var opponentScore = isTeamA ? match.TeamBScore : match.TeamAScore;
            var opponent = isTeamA ? (match.TeamB?.Name ?? "Opponent") : (match.TeamA?.Name ?? "Opponent");
            var result = match.WinnerTeamId == null
                ? "Draw"
                : match.WinnerTeamId == teamId
                    ? "Win"
                    : "Loss";

            return new TeamMatchHistoryDto
            {
                MatchId = match.Id,
                Opponent = opponent,
                TeamScore = teamScore,
                OpponentScore = opponentScore,
                MatchDate = match.MatchDate,
                Venue = match.Venue,
                Result = result,
                HasDetails = true
            };
        }).ToList();

        var wins = teamMatches.Count(m => m.WinnerTeamId == teamId);
        return new TeamDetailsDto
        {
            TeamId = team.Id,
            SportId = team.SportId,
            SportName = team.Sport.Name,
            TeamName = team.Name,
            CaptainName = captainName,
            MatchesPlayed = teamMatches.Count,
            Wins = wins,
            Losses = Math.Max(0, teamMatches.Count - wins),
            TotalMembers = members.Count,
            Members = members,
            MatchHistory = matchHistory
        };
    }

    public async Task<PlayerPerformanceSummaryDto?> GetPlayerPerformanceAsync(int playerId)
    {
        var player = await _context.Players
            .AsNoTracking()
            .Include(p => p.Team)
            .ThenInclude(t => t!.Sport)
            .FirstOrDefaultAsync(p => p.Id == playerId);

        if (player == null || player.Team == null || player.Team.Sport == null)
        {
            return null;
        }

        var statRows = await _context.PlayerStats
            .AsNoTracking()
            .Include(ps => ps.Match)
            .ThenInclude(m => m!.TeamA)
            .Include(ps => ps.Match)
            .ThenInclude(m => m!.TeamB)
            .Where(ps => ps.PlayerId == playerId)
            .ToListAsync();

        var aggregated = statRows
            .GroupBy(ps => ps.StatType)
            .Select(g => new StatEntryDto { StatType = g.Key, Value = g.Sum(x => x.Value) })
            .OrderBy(x => x.StatType)
            .ToList();

        var matchWise = statRows
            .Where(ps => ps.Match != null && ps.Match.TeamA != null && ps.Match.TeamB != null)
            .GroupBy(ps => ps.MatchId)
            .Select(g =>
            {
                var first = g.First();
                var match = first.Match!;
                var opponent = match.TeamAId == player.TeamId ? match.TeamB!.Name : match.TeamA!.Name;

                return new PlayerMatchPerformanceDto
                {
                    MatchId = match.Id,
                    MatchDate = match.MatchDate,
                    MatchLabel = $"{match.TeamA!.Name} vs {match.TeamB!.Name}",
                    Opponent = opponent,
                    Stats = g.Select(x => new StatEntryDto { StatType = x.StatType, Value = x.Value })
                        .OrderBy(x => x.StatType)
                        .ToList()
                };
            })
            .OrderByDescending(x => x.MatchDate)
            .ToList();

        return new PlayerPerformanceSummaryDto
        {
            PlayerId = player.Id,
            PlayerName = player.FullName,
            TeamId = player.TeamId,
            TeamName = player.Team.Name,
            SportId = player.Team.SportId,
            SportName = player.Team.Sport.Name,
            Role = player.Role,
            AggregatedStats = aggregated,
            MatchWisePerformance = matchWise
        };
    }

    public async Task<SportCardDto> CreateSportAsync(CreateSportRequest request)
    {
        var sport = new Sport
        {
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.Sports.Add(sport);
        await _context.SaveChangesAsync();

        return new SportCardDto
        {
            Id = sport.Id,
            Name = sport.Name,
            Icon = ResolveIcon(sport.Name),
            TotalMatchesPlayed = 0
        };
    }

    public async Task<TeamSummaryDto> CreateTeamAsync(CreateTeamRequest request)
    {
        var team = new Team
        {
            Name = request.Name.Trim(),
            SportId = request.SportId,
            IsApproved = true,
            ApprovedAt = DateTime.UtcNow
        };

        _context.Teams.Add(team);
        await _context.SaveChangesAsync();

        return new TeamSummaryDto
        {
            TeamId = team.Id,
            TeamName = team.Name,
            CaptainName = "TBD",
            MemberCount = 0,
            MatchesPlayed = 0,
            Wins = 0,
            Losses = 0
        };
    }

    public async Task<object> CreatePlayerAsync(CreatePlayerRequest request)
    {
        var player = new Player
        {
            FullName = request.FullName.Trim(),
            Role = request.Role.Trim(),
            TeamId = request.TeamId,
            IsApproved = true,
            ApprovedAt = DateTime.UtcNow,
            CreatedAt = DateTime.UtcNow
        };

        _context.Players.Add(player);
        await _context.SaveChangesAsync();

        return new
        {
            player.Id,
            player.FullName,
            player.Role,
            player.TeamId
        };
    }

    public async Task<MatchListItemDto> CreateMatchAsync(CreateMatchRequest request)
    {
        var teamA = await _context.Teams.AsNoTracking().FirstOrDefaultAsync(t => t.Id == request.TeamAId);
        var teamB = await _context.Teams.AsNoTracking().FirstOrDefaultAsync(t => t.Id == request.TeamBId);

        if (teamA == null || teamB == null)
        {
            throw new InvalidOperationException("Team information is invalid.");
        }

        var winnerTeamId = request.WinnerTeamId ?? InferWinnerTeamId(request.TeamAId, request.TeamBId, request.TeamAScore, request.TeamBScore);

        var match = new SportMatch
        {
            SportId = request.SportId,
            TeamAId = request.TeamAId,
            TeamBId = request.TeamBId,
            TeamAScore = request.TeamAScore,
            TeamBScore = request.TeamBScore,
            MatchDate = request.MatchDate,
            WinnerTeamId = winnerTeamId,
            Venue = request.Venue
        };

        _context.SportMatches.Add(match);
        await _context.SaveChangesAsync();

        var winnerName = winnerTeamId == request.TeamAId ? teamA.Name : winnerTeamId == request.TeamBId ? teamB.Name : null;

        return new MatchListItemDto
        {
            Id = match.Id,
            TeamAName = teamA.Name,
            TeamBName = teamB.Name,
            TeamACaptain = "TBD",
            TeamBCaptain = "TBD",
            TeamAScore = match.TeamAScore,
            TeamBScore = match.TeamBScore,
            MatchDate = match.MatchDate,
            Venue = match.Venue,
            Winner = winnerName,
            DurationLabel = ResolveDurationLabel(match.MatchDate, null),
            Participants = []
        };
    }

    public async Task<StatEntryDto> UpsertPlayerStatAsync(UpsertPlayerStatRequest request)
    {
        var statType = request.StatType.Trim();

        var existing = await _context.PlayerStats.FirstOrDefaultAsync(ps =>
            ps.MatchId == request.MatchId &&
            ps.PlayerId == request.PlayerId &&
            ps.StatType == statType);

        if (existing == null)
        {
            _context.PlayerStats.Add(new PlayerStat
            {
                MatchId = request.MatchId,
                PlayerId = request.PlayerId,
                StatType = statType,
                Value = request.Value
            });
        }
        else
        {
            existing.Value = request.Value;
        }

        await _context.SaveChangesAsync();

        return new StatEntryDto
        {
            StatType = statType,
            Value = request.Value
        };
    }

    private static MatchListItemDto ToMatchListItem(
        SportMatch m,
        IReadOnlyDictionary<int, string> captains,
        IReadOnlyDictionary<int, List<MatchParticipantDto>> participantsByMatch)
    {
        return new MatchListItemDto
        {
            Id = m.Id,
            TeamAName = m.TeamA?.Name ?? "Team A",
            TeamBName = m.TeamB?.Name ?? "Team B",
            TeamACaptain = captains.GetValueOrDefault(m.TeamAId, "TBD"),
            TeamBCaptain = captains.GetValueOrDefault(m.TeamBId, "TBD"),
            TeamAScore = m.TeamAScore,
            TeamBScore = m.TeamBScore,
            MatchDate = m.MatchDate,
            Venue = m.Venue,
            Winner = m.WinnerTeam?.Name,
            DurationLabel = ResolveDurationLabel(m.MatchDate, null),
            HasDetails = true,
            Participants = participantsByMatch.GetValueOrDefault(m.Id, [])
        };
    }

    private async Task<List<TeamManagementTeam>> GetTeamManagementTeamsForSportAsync(string sportName)
    {
        var teams = await _context.TeamManagementTeams
            .AsNoTracking()
            .OrderBy(t => t.Name)
            .ToListAsync();

        return teams
            .Where(t => NormalizeSportName(t.SportType) == NormalizeSportName(sportName))
            .Take(1)
            .ToList();
    }

    private static List<TeamSummaryDto> BuildTeamManagementSummaries(
        List<TeamManagementTeam> teams,
        Dictionary<int, List<TeamManagementMembership>> membershipsByTeam,
        Dictionary<int, SimpleUserLookup> usersById)
    {
        return teams.Select(team =>
        {
            var teamMembers = membershipsByTeam.GetValueOrDefault(team.Id, []);
            var captainMembership = teamMembers.FirstOrDefault(m => m.Role == TeamManagementRoles.Captain)
                ?? teamMembers.FirstOrDefault(m => m.UserId == team.CaptainUserId);

            var captainName = captainMembership != null && usersById.TryGetValue(captainMembership.UserId, out var captainUser)
                ? ResolveDisplayName(captainUser.FullName, captainUser.Username, captainMembership.UserId)
                : "TBD";

            return new TeamSummaryDto
            {
                TeamId = team.Id,
                TeamName = team.Name,
                CaptainName = captainName,
                MemberCount = teamMembers.Count,
                MatchesPlayed = 0,
                Wins = 0,
                Losses = 0,
                Members = teamMembers
                    .Select(member =>
                    {
                        usersById.TryGetValue(member.UserId, out var user);
                        return new TeamMemberPreviewDto
                        {
                            PlayerId = member.UserId,
                            PlayerName = ResolveDisplayName(user?.FullName, user?.Username, member.UserId),
                            Role = member.Role
                        };
                    })
                    .OrderByDescending(member => member.Role.Equals(TeamManagementRoles.Captain, StringComparison.OrdinalIgnoreCase))
                    .ThenBy(member => member.PlayerName)
                    .ToList()
            };
        }).ToList();
    }

    private async Task<Dictionary<int, string>> BuildCaptainLookupAsync(IEnumerable<int> teamIds)
    {
        var ids = teamIds.Distinct().ToList();
        if (!ids.Count.Equals(0))
        {
            var players = await _context.Players
                .AsNoTracking()
                .Where(p => ids.Contains(p.TeamId))
                .Select(p => new { p.TeamId, p.FullName, p.Role })
                .ToListAsync();

            return players
                .GroupBy(p => p.TeamId)
                .ToDictionary(
                    g => g.Key,
                    g => g.FirstOrDefault(x => IsCaptainRole(x.Role))?.FullName
                        ?? g.OrderBy(x => x.FullName).First().FullName);
        }

        return [];
    }

    private static bool IsCaptainRole(string? role)
    {
        if (string.IsNullOrWhiteSpace(role))
        {
            return false;
        }

        return role.Contains("captain", StringComparison.OrdinalIgnoreCase);
    }

    private static string ResolveIcon(string sportName)
    {
        return SportIcons.TryGetValue(sportName, out var icon) ? icon : "🏅";
    }

    private static string NormalizeSportName(string? value)
    {
        return (value ?? string.Empty).Trim().ToLower().Replace(" ", string.Empty);
    }

    private static string ResolveDisplayName(string? fullName, string? username, int userId)
    {
        if (!string.IsNullOrWhiteSpace(fullName))
        {
            return fullName;
        }

        if (!string.IsNullOrWhiteSpace(username))
        {
            return username;
        }

        return $"User #{userId}";
    }

    private static string ResolveDurationLabel(DateTime matchDate, DateTime? endDate)
    {
        if (!endDate.HasValue || endDate <= matchDate)
        {
            return "Not recorded";
        }

        var duration = endDate.Value - matchDate;
        if (duration.TotalMinutes < 60)
        {
            return $"{Math.Max(1, (int)Math.Round(duration.TotalMinutes))} mins";
        }

        var hours = (int)duration.TotalHours;
        var minutes = duration.Minutes;
        return minutes == 0 ? $"{hours} hr" : $"{hours} hr {minutes} min";
    }

    private static int? InferWinnerTeamId(int teamAId, int teamBId, string teamAScore, string teamBScore)
    {
        var a = ParseComparableScore(teamAScore);
        var b = ParseComparableScore(teamBScore);

        if (!a.HasValue || !b.HasValue)
        {
            return null;
        }

        if (a > b)
        {
            return teamAId;
        }

        if (b > a)
        {
            return teamBId;
        }

        return null;
    }

    private static decimal? ParseComparableScore(string score)
    {
        var digits = new string(score.Where(c => char.IsDigit(c) || c == '.').ToArray());
        return decimal.TryParse(digits, out var parsed) ? parsed : null;
    }
}
