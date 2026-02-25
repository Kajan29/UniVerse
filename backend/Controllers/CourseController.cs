// TODO: Implement CourseController - Course management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CourseController : ControllerBase
{
    // TODO: Inject ICourseService

    [HttpGet]
    public async Task<IActionResult> GetAllCourses()
    {
        // TODO: Implement get all courses
        throw new NotImplementedException();
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetCourseById(int id)
    {
        // TODO: Implement get course by id
        throw new NotImplementedException();
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateCourse()
    {
        // TODO: Implement create course
        throw new NotImplementedException();
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateCourse(int id)
    {
        // TODO: Implement update course
        throw new NotImplementedException();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteCourse(int id)
    {
        // TODO: Implement delete course
        throw new NotImplementedException();
    }

    [HttpGet("{id}/students")]
    [Authorize(Roles = "Admin,Faculty")]
    public async Task<IActionResult> GetCourseStudents(int id)
    {
        // TODO: Implement get course students
        throw new NotImplementedException();
    }
}
