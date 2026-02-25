// TODO: Implement FacultyController - Faculty management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FacultyController : ControllerBase
{
    // TODO: Inject IFacultyService

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAllFaculty()
    {
        // TODO: Implement get all faculty
        throw new NotImplementedException();
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetFacultyById(int id)
    {
        // TODO: Implement get faculty by id
        throw new NotImplementedException();
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateFaculty()
    {
        // TODO: Implement create faculty
        throw new NotImplementedException();
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateFaculty(int id)
    {
        // TODO: Implement update faculty
        throw new NotImplementedException();
    }

    [HttpGet("{id}/courses")]
    public async Task<IActionResult> GetFacultyCourses(int id)
    {
        // TODO: Implement get faculty courses
        throw new NotImplementedException();
    }
}
