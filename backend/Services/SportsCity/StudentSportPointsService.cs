using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;

namespace UniVerse.Api.Services.SportsCity
{
    public interface IStudentSportPointsService
    {
        Task<StudentSportPoints?> GetOrCreatePointsAsync(int studentId, string sportType);
        Task<StudentSportPoints?> GetOrCreatePointsByFacilityAsync(int studentId, int facilityId);
        Task<StudentSportPoints?> GetPointsAsync(int studentId, string sportType, int year, int month);
        Task<List<StudentSportPoints>> GetAllStudentPointsAsync(int studentId);
        Task<List<StudentSportPointsDto>> GetAllStudentPointsDtoAsync(int studentId);
        Task<StudentSportPointsDto?> GetSportPointsDtoAsync(int studentId, string sportType);
        Task<StudentSportPointsDto?> GetFacilityPointsDtoAsync(int studentId, int facilityId);
        Task<bool> CheckPointsAvailabilityAsync(int studentId, string sportType, int requiredPoints);
        Task<bool> CheckPointsAvailabilityByFacilityAsync(int studentId, int facilityId, int requiredPoints);
        Task<bool> DeductPointsAsync(int studentId, string sportType, int pointsToDeduct);
        Task<bool> DeductPointsByFacilityAsync(int studentId, int facilityId, int pointsToDeduct);
        Task<bool> RefundPointsAsync(int studentId, string sportType, int pointsToRefund);
        Task<bool> RefundPointsByFacilityAsync(int studentId, int facilityId, int pointsToRefund);
        IReadOnlyList<string> GetSupportedSports();
    }

    public class StudentSportPointsService : IStudentSportPointsService
    {
        private readonly AppDbContext _context;

        private static readonly string[] SupportedSports =
        {
            "Cricket",
            "Football",
            "Badminton",
            "Basketball",
            "Chess",
            "Swimming",
            "Tennis",
            "Volleyball"
        };

        public StudentSportPointsService(AppDbContext context)
        {
            _context = context;
        }

        public IReadOnlyList<string> GetSupportedSports() => SupportedSports;

        public async Task<StudentSportPoints?> GetOrCreatePointsAsync(int studentId, string sportType)
        {
            var now = DateTime.UtcNow;
            var year = now.Year;
            var month = now.Month;
            var normalizedSportType = NormalizeSportTypeOrThrow(sportType);

            return await GetOrCreatePointsForMonthAsync(studentId, normalizedSportType, year, month);
        }

        public async Task<StudentSportPoints?> GetOrCreatePointsByFacilityAsync(int studentId, int facilityId)
        {
            var sportType = await ResolveSportTypeFromFacilityAsync(facilityId);
            if (sportType == null)
            {
                return null;
            }

            return await GetOrCreatePointsAsync(studentId, sportType);
        }

        public async Task<StudentSportPoints?> GetPointsAsync(int studentId, string sportType, int year, int month)
        {
            var normalizedSportType = NormalizeSportTypeOrThrow(sportType);

            return await _context.Set<StudentSportPoints>()
                .Include(p => p.Student)
                .FirstOrDefaultAsync(p =>
                    p.StudentId == studentId &&
                    p.SportType == normalizedSportType &&
                    p.Year == year &&
                    p.Month == month);
        }

        public async Task<List<StudentSportPoints>> GetAllStudentPointsAsync(int studentId)
        {
            var now = DateTime.UtcNow;
            var year = now.Year;
            var month = now.Month;

            await EnsureCurrentMonthSportPointsAsync(studentId);

            return await _context.Set<StudentSportPoints>()
                .Include(p => p.Student)
                .Where(p => p.StudentId == studentId && p.Year == year && p.Month == month)
                .OrderBy(p => p.SportType)
                .ToListAsync();
        }

        public async Task<List<StudentSportPointsDto>> GetAllStudentPointsDtoAsync(int studentId)
        {
            var points = await GetAllStudentPointsAsync(studentId);

            return points.Select(p => new StudentSportPointsDto
            {
                Id = p.Id,
                StudentId = p.StudentId,
                StudentName = $"{p.Student.FirstName} {p.Student.LastName}",
                StudentEmail = p.Student.Email,
                SportType = p.SportType,
                Year = p.Year,
                Month = p.Month,
                MonthlyPoints = p.MonthlyPoints,
                UsedPoints = p.UsedPoints,
                RemainingPoints = p.RemainingPoints
            }).ToList();
        }

        public async Task<StudentSportPointsDto?> GetSportPointsDtoAsync(int studentId, string sportType)
        {
            var points = await GetOrCreatePointsAsync(studentId, sportType);

            if (points == null)
            {
                return null;
            }

            return new StudentSportPointsDto
            {
                Id = points.Id,
                StudentId = points.StudentId,
                StudentName = $"{points.Student.FirstName} {points.Student.LastName}",
                StudentEmail = points.Student.Email,
                SportType = points.SportType,
                Year = points.Year,
                Month = points.Month,
                MonthlyPoints = points.MonthlyPoints,
                UsedPoints = points.UsedPoints,
                RemainingPoints = points.RemainingPoints
            };
        }

        public async Task<StudentSportPointsDto?> GetFacilityPointsDtoAsync(int studentId, int facilityId)
        {
            var sportType = await ResolveSportTypeFromFacilityAsync(facilityId);
            if (sportType == null)
            {
                return null;
            }

            return await GetSportPointsDtoAsync(studentId, sportType);
        }

        public async Task<bool> CheckPointsAvailabilityAsync(int studentId, string sportType, int requiredPoints)
        {
            var points = await GetOrCreatePointsAsync(studentId, sportType);
            return points != null && points.RemainingPoints >= requiredPoints;
        }

        public async Task<bool> CheckPointsAvailabilityByFacilityAsync(int studentId, int facilityId, int requiredPoints)
        {
            var sportType = await ResolveSportTypeFromFacilityAsync(facilityId);
            if (sportType == null)
            {
                return false;
            }

            return await CheckPointsAvailabilityAsync(studentId, sportType, requiredPoints);
        }

        public async Task<bool> DeductPointsAsync(int studentId, string sportType, int pointsToDeduct)
        {
            var points = await GetOrCreatePointsAsync(studentId, sportType);

            if (points == null || points.RemainingPoints < pointsToDeduct)
            {
                return false;
            }

            points.UsedPoints += pointsToDeduct;
            points.UpdatedAt = DateTime.UtcNow;

            _context.Set<StudentSportPoints>().Update(points);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> DeductPointsByFacilityAsync(int studentId, int facilityId, int pointsToDeduct)
        {
            var sportType = await ResolveSportTypeFromFacilityAsync(facilityId);
            if (sportType == null)
            {
                return false;
            }

            return await DeductPointsAsync(studentId, sportType, pointsToDeduct);
        }

        public async Task<bool> RefundPointsAsync(int studentId, string sportType, int pointsToRefund)
        {
            var points = await GetOrCreatePointsAsync(studentId, sportType);

            if (points == null)
            {
                return false;
            }

            points.UsedPoints = Math.Max(0, points.UsedPoints - pointsToRefund);
            points.UpdatedAt = DateTime.UtcNow;

            _context.Set<StudentSportPoints>().Update(points);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> RefundPointsByFacilityAsync(int studentId, int facilityId, int pointsToRefund)
        {
            var sportType = await ResolveSportTypeFromFacilityAsync(facilityId);
            if (sportType == null)
            {
                return false;
            }

            return await RefundPointsAsync(studentId, sportType, pointsToRefund);
        }

        private async Task EnsureCurrentMonthSportPointsAsync(int studentId)
        {
            var now = DateTime.UtcNow;
            var year = now.Year;
            var month = now.Month;

            var student = await _context.Users.FindAsync(studentId);
            if (student == null)
            {
                return;
            }

            var existingSports = await _context.Set<StudentSportPoints>()
                .Where(p => p.StudentId == studentId && p.Year == year && p.Month == month)
                .Select(p => p.SportType)
                .ToListAsync();

            var missingSports = SupportedSports
                .Where(s => !existingSports.Contains(s, StringComparer.OrdinalIgnoreCase))
                .ToList();

            if (!missingSports.Any())
            {
                return;
            }

            foreach (var sport in missingSports)
            {
                _context.Set<StudentSportPoints>().Add(new StudentSportPoints
                {
                    StudentId = studentId,
                    SportType = sport,
                    Year = year,
                    Month = month,
                    MonthlyPoints = 10,
                    UsedPoints = 0,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }

            await _context.SaveChangesAsync();
        }

        private async Task<StudentSportPoints?> GetOrCreatePointsForMonthAsync(int studentId, string sportType, int year, int month)
        {
            var student = await _context.Users.FindAsync(studentId);
            if (student == null)
            {
                return null;
            }

            var normalizedSportType = NormalizeSportTypeOrThrow(sportType);

            var points = await _context.Set<StudentSportPoints>()
                .Include(p => p.Student)
                .FirstOrDefaultAsync(p =>
                    p.StudentId == studentId &&
                    p.SportType == normalizedSportType &&
                    p.Year == year &&
                    p.Month == month);

            if (points == null)
            {
                points = new StudentSportPoints
                {
                    StudentId = studentId,
                    SportType = normalizedSportType,
                    Year = year,
                    Month = month,
                    MonthlyPoints = 10,
                    UsedPoints = 0,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                _context.Set<StudentSportPoints>().Add(points);
                await _context.SaveChangesAsync();

                await _context.Entry(points).Reference(p => p.Student).LoadAsync();
            }

            return points;
        }

        private async Task<string?> ResolveSportTypeFromFacilityAsync(int facilityId)
        {
            var facility = await _context.Facilities
                .AsNoTracking()
                .FirstOrDefaultAsync(f => f.Id == facilityId);

            if (facility == null)
            {
                return null;
            }

            try
            {
                return NormalizeSportTypeOrThrow(facility.SportType);
            }
            catch (ArgumentException)
            {
                return null;
            }
        }

        private static string NormalizeSportTypeOrThrow(string sportType)
        {
            if (string.IsNullOrWhiteSpace(sportType))
            {
                throw new ArgumentException("Sport type is required.", nameof(sportType));
            }

            var normalized = SupportedSports.FirstOrDefault(s =>
                string.Equals(s, sportType.Trim(), StringComparison.OrdinalIgnoreCase));

            if (normalized == null)
            {
                throw new ArgumentException(
                    $"Unsupported sport type '{sportType}'. Supported sports: {string.Join(", ", SupportedSports)}",
                    nameof(sportType));
            }

            return normalized;
        }
    }
}
