// TODO: Implement GradeController - Grade management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GradeController : ControllerBase
{
    // TODO: Inject IGradeService

    [HttpGet("course/{courseId}")]
    [Authorize(Roles = "Admin,Faculty")]
    public async Task<IActionResult> GetCourseGrades(int courseId)
    {
        // TODO: Implement get course grades
        throw new NotImplementedException();
    }

    [HttpPost]
    [Authorize(Roles = "Faculty")]
    public async Task<IActionResult> AddGrade()
    {
        // TODO: Implement add grade
        throw new NotImplementedException();
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Faculty")]
    public async Task<IActionResult> UpdateGrade(int id)
    {
        // TODO: Implement update grade
        throw new NotImplementedException();
    }

    [HttpGet("student/{studentId}")]
    public async Task<IActionResult> GetStudentGrades(int studentId)
    {
        // TODO: Implement get student grades
        throw new NotImplementedException();
    }

    [HttpGet("student/{studentId}/gpa")]
    public async Task<IActionResult> GetStudentGPA(int studentId)
    {
        // TODO: Implement calculate GPA
        throw new NotImplementedException();
    }

    [HttpGet("report/{courseId}")]
    [Authorize(Roles = "Admin,Faculty")]
    public async Task<IActionResult> GetGradeReport(int courseId)
    {
        // TODO: Implement grade report
        throw new NotImplementedException();
    }
}
