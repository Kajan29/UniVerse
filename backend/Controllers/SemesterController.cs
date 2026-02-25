// TODO: Implement SemesterController - Semester management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SemesterController : ControllerBase
{
    // TODO: Inject ISemesterService

    [HttpGet]
    public async Task<IActionResult> GetAllSemesters()
    {
        // TODO: Implement get all semesters
        throw new NotImplementedException();
    }

    [HttpGet("current")]
    public async Task<IActionResult> GetCurrentSemester()
    {
        // TODO: Implement get current semester
        throw new NotImplementedException();
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateSemester()
    {
        // TODO: Implement create semester
        throw new NotImplementedException();
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateSemester(int id)
    {
        // TODO: Implement update semester
        throw new NotImplementedException();
    }

    [HttpPost("{id}/set-current")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetCurrentSemester(int id)
    {
        // TODO: Implement set current semester
        throw new NotImplementedException();
    }
}
