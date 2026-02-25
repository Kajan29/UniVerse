// TODO: Implement StudentController - Student management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StudentController : ControllerBase
{
    // TODO: Inject IStudentService

    [HttpGet]
    [Authorize(Roles = "Admin,Faculty")]
    public async Task<IActionResult> GetAllStudents()
    {
        // TODO: Implement get all students
        throw new NotImplementedException();
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetStudentById(int id)
    {
        // TODO: Implement get student by id
        throw new NotImplementedException();
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateStudent()
    {
        // TODO: Implement create student
        throw new NotImplementedException();
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateStudent(int id)
    {
        // TODO: Implement update student
        throw new NotImplementedException();
    }

    [HttpGet("{id}/courses")]
    public async Task<IActionResult> GetStudentCourses(int id)
    {
        // TODO: Implement get student courses
        throw new NotImplementedException();
    }

    [HttpGet("{id}/grades")]
    public async Task<IActionResult> GetStudentGrades(int id)
    {
        // TODO: Implement get student grades
        throw new NotImplementedException();
    }

    [HttpGet("{id}/attendance")]
    public async Task<IActionResult> GetStudentAttendance(int id)
    {
        // TODO: Implement get student attendance
        throw new NotImplementedException();
    }
}
