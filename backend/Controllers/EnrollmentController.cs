// TODO: Implement EnrollmentController - Enrollment management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EnrollmentController : ControllerBase
{
    // TODO: Inject IEnrollmentService

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAllEnrollments()
    {
        // TODO: Implement get all enrollments
        throw new NotImplementedException();
    }

    [HttpPost]
    public async Task<IActionResult> EnrollStudent()
    {
        // TODO: Implement student enrollment
        throw new NotImplementedException();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DropCourse(int id)
    {
        // TODO: Implement drop course
        throw new NotImplementedException();
    }

    [HttpGet("student/{studentId}")]
    public async Task<IActionResult> GetStudentEnrollments(int studentId)
    {
        // TODO: Implement get student enrollments
        throw new NotImplementedException();
    }

    [HttpGet("course/{courseId}")]
    [Authorize(Roles = "Admin,Faculty")]
    public async Task<IActionResult> GetCourseEnrollments(int courseId)
    {
        // TODO: Implement get course enrollments
        throw new NotImplementedException();
    }
}
