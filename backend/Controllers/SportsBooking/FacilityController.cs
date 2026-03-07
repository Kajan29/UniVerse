using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.SportsBooking;
using UniVerse.Api.Services.SportsBooking;

namespace UniVerse.Api.Controllers.SportsBooking;

[ApiController]
[Route("api/facilities")]
public class FacilityController : ControllerBase
{
    private readonly IFacilityService _facilityService;
    private readonly ILogger<FacilityController> _logger;

    public FacilityController(IFacilityService facilityService, ILogger<FacilityController> logger)
    {
        _facilityService = facilityService;
        _logger = logger;
    }

    // GET: api/facilities
    [HttpGet]
    public async Task<IActionResult> GetAllFacilities([FromQuery] bool includeInactive = false)
    {
        try
        {
            var facilities = await _facilityService.GetAllFacilitiesAsync(includeInactive);
            return Ok(facilities);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting facilities");
            return StatusCode(500, new { message = "Error retrieving facilities" });
        }
    }

    // GET: api/facilities/{id}
    [HttpGet("{id}")]
    public async Task<IActionResult> GetFacilityById(int id)
    {
        try
        {
            var facility = await _facilityService.GetFacilityByIdAsync(id);
            if (facility == null)
                return NotFound(new { message = "Facility not found" });

            return Ok(facility);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting facility by id");
            return StatusCode(500, new { message = "Error retrieving facility" });
        }
    }

    // GET: api/facilities/by-sport/{sportType}
    [HttpGet("by-sport/{sportType}")]
    public async Task<IActionResult> GetFacilitiesBySportType(string sportType)
    {
        try
        {
            var facilities = await _facilityService.GetFacilitiesBySportTypeAsync(sportType);
            return Ok(facilities);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting facilities by sport type");
            return StatusCode(500, new { message = "Error retrieving facilities" });
        }
    }

    // POST: api/facilities (Admin only)
    [HttpPost]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> CreateFacility([FromBody] CreateFacilityDto dto)
    {
        try
        {
            var facility = await _facilityService.CreateFacilityAsync(dto);
            return CreatedAtAction(nameof(GetFacilityById), new { id = facility.Id }, facility);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating facility");
            return StatusCode(500, new { message = "Error creating facility" });
        }
    }

    // PUT: api/facilities/{id} (Admin only)
    [HttpPut("{id}")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> UpdateFacility(int id, [FromBody] UpdateFacilityDto dto)
    {
        try
        {
            var facility = await _facilityService.UpdateFacilityAsync(id, dto);
            if (facility == null)
                return NotFound(new { message = "Facility not found" });

            return Ok(facility);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating facility");
            return StatusCode(500, new { message = "Error updating facility" });
        }
    }

    // DELETE: api/facilities/{id} (Admin only)
    [HttpDelete("{id}")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> DeleteFacility(int id)
    {
        try
        {
            var success = await _facilityService.DeleteFacilityAsync(id);
            if (!success)
                return NotFound(new { message = "Facility not found" });

            return Ok(new { message = "Facility deleted successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting facility");
            return StatusCode(500, new { message = "Error deleting facility" });
        }
    }
}
