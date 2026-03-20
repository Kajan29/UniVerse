using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.Services.SportsCity;

namespace UniVerse.Api.Controllers.SportsCity
{
    /// <summary>
    /// Controller for managing student points per sport type.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class StudentSportPointsController : ControllerBase
    {
        private readonly IStudentSportPointsService _pointsService;

        public StudentSportPointsController(IStudentSportPointsService pointsService)
        {
            _pointsService = pointsService;
        }

        /// <summary>
        /// Get all sport points for a specific student in the current month.
        /// </summary>
        /// <param name="studentId">Student ID</param>
        /// <returns>List of points per sport for the student</returns>
        [HttpGet("student/{studentId}")]
        public async Task<IActionResult> GetStudentPoints(int studentId)
        {
            var points = await _pointsService.GetAllStudentPointsDtoAsync(studentId);
            return Ok(points);
        }

        /// <summary>
        /// Get points for a specific student and facility (resolved to the facility's sport type).
        /// </summary>
        /// <param name="studentId">Student ID</param>
        /// <param name="facilityId">Facility ID</param>
        /// <returns>Points information for the student at this facility</returns>
        [HttpGet("student/{studentId}/facility/{facilityId}")]
        public async Task<IActionResult> GetFacilityPoints(int studentId, int facilityId)
        {
            var points = await _pointsService.GetFacilityPointsDtoAsync(studentId, facilityId);

            if (points == null)
            {
                return NotFound(new { message = "Student or facility not found" });
            }

            return Ok(points);
        }

        /// <summary>
        /// Get points for a specific student and sport type.
        /// </summary>
        [HttpGet("student/{studentId}/sport/{sportType}")]
        public async Task<IActionResult> GetSportPoints(int studentId, string sportType)
        {
            try
            {
                var points = await _pointsService.GetSportPointsDtoAsync(studentId, sportType);

                if (points == null)
                {
                    return NotFound(new { message = "Student not found" });
                }

                return Ok(points);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        /// <summary>
        /// Check if student has enough points for a specific facility (using its sport type bucket).
        /// </summary>
        /// <param name="studentId">Student ID</param>
        /// <param name="facilityId">Facility ID</param>
        /// <param name="requiredPoints">Required points</param>
        /// <returns>Boolean indicating if student has enough points</returns>
        [HttpGet("check-availability")]
        public async Task<IActionResult> CheckPointsAvailability(
            [FromQuery] int studentId,
            [FromQuery] int facilityId,
            [FromQuery] int requiredPoints)
        {
            var hasPoints = await _pointsService.CheckPointsAvailabilityByFacilityAsync(studentId, facilityId, requiredPoints);

            return Ok(new
            {
                hasPoints,
                message = hasPoints ? "Sufficient points available" : "Insufficient points"
            });
        }
    }
}
