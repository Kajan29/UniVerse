using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.SportsCity;
using UniVerse.Api.Models.SportsCity;

namespace UniVerse.Api.Services.SportsCity
{
    public interface IStudentPointsService
    {
        Task<StudentPointsDto?> GetOrCreateMonthlyPointsAsync(int studentId);
        Task<StudentPointsDto?> GetStudentPointsAsync(int studentId, int year, int month);
        Task<bool> CheckPointsAvailabilityAsync(int studentId, int pointsRequired);
        Task<bool> DeductPointsAsync(int studentId, int points);
        Task<bool> RefundPointsAsync(int studentId, int points);
    }

    public class StudentPointsService : IStudentPointsService
    {
        private readonly AppDbContext _context;

        public StudentPointsService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<StudentPointsDto?> GetOrCreateMonthlyPointsAsync(int studentId)
        {
            var now = DateTime.UtcNow;
            var year = now.Year;
            var month = now.Month;

            var points = await _context.StudentMonthlyPoints
                .Include(p => p.Student)
                .FirstOrDefaultAsync(p => p.StudentId == studentId && p.Year == year && p.Month == month);

            if (points == null)
            {
                // Create new monthly points entry
                points = new StudentMonthlyPoints
                {
                    StudentId = studentId,
                    Year = year,
                    Month = month,
                    TotalPoints = 10,
                    PointsUsed = 0
                };

                _context.StudentMonthlyPoints.Add(points);
                await _context.SaveChangesAsync();

                // Reload to include Student navigation
                points = await _context.StudentMonthlyPoints
                    .Include(p => p.Student)
                    .FirstAsync(p => p.Id == points.Id);
            }

            return new StudentPointsDto
            {
                StudentId = points.StudentId,
                StudentName = $"{points.Student.FirstName} {points.Student.LastName}",
                StudentEmail = points.Student.Email,
                Year = points.Year,
                Month = points.Month,
                TotalPoints = points.TotalPoints,
                PointsUsed = points.PointsUsed,
                RemainingPoints = points.RemainingPoints
            };
        }

        public async Task<StudentPointsDto?> GetStudentPointsAsync(int studentId, int year, int month)
        {
            var points = await _context.StudentMonthlyPoints
                .Include(p => p.Student)
                .FirstOrDefaultAsync(p => p.StudentId == studentId && p.Year == year && p.Month == month);

            if (points == null)
                return null;

            return new StudentPointsDto
            {
                StudentId = points.StudentId,
                StudentName = $"{points.Student.FirstName} {points.Student.LastName}",
                StudentEmail = points.Student.Email,
                Year = points.Year,
                Month = points.Month,
                TotalPoints = points.TotalPoints,
                PointsUsed = points.PointsUsed,
                RemainingPoints = points.RemainingPoints
            };
        }

        public async Task<bool> CheckPointsAvailabilityAsync(int studentId, int pointsRequired)
        {
            var points = await GetOrCreateMonthlyPointsAsync(studentId);
            return points != null && points.RemainingPoints >= pointsRequired;
        }

        public async Task<bool> DeductPointsAsync(int studentId, int points)
        {
            var now = DateTime.UtcNow;
            var monthlyPoints = await _context.StudentMonthlyPoints
                .FirstOrDefaultAsync(p => p.StudentId == studentId && p.Year == now.Year && p.Month == now.Month);

            if (monthlyPoints == null || monthlyPoints.RemainingPoints < points)
                return false;

            monthlyPoints.PointsUsed += points;
            monthlyPoints.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> RefundPointsAsync(int studentId, int points)
        {
            var now = DateTime.UtcNow;
            var monthlyPoints = await _context.StudentMonthlyPoints
                .FirstOrDefaultAsync(p => p.StudentId == studentId && p.Year == now.Year && p.Month == now.Month);

            if (monthlyPoints == null)
                return false;

            monthlyPoints.PointsUsed = Math.Max(0, monthlyPoints.PointsUsed - points);
            monthlyPoints.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return true;
        }
    }
}
