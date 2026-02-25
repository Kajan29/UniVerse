// TODO: Implement LibraryController - Library management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LibraryController : ControllerBase
{
    // TODO: Inject ILibraryService

    [HttpGet("books")]
    public async Task<IActionResult> GetAllBooks()
    {
        // TODO: Implement get all books
        throw new NotImplementedException();
    }

    [HttpGet("books/{id}")]
    public async Task<IActionResult> GetBookById(int id)
    {
        // TODO: Implement get book by id
        throw new NotImplementedException();
    }

    [HttpPost("books")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AddBook()
    {
        // TODO: Implement add book
        throw new NotImplementedException();
    }

    [HttpPut("books/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateBook(int id)
    {
        // TODO: Implement update book
        throw new NotImplementedException();
    }

    [HttpPost("borrow")]
    [Authorize]
    public async Task<IActionResult> BorrowBook()
    {
        // TODO: Implement borrow book
        throw new NotImplementedException();
    }

    [HttpPost("return/{borrowingId}")]
    [Authorize]
    public async Task<IActionResult> ReturnBook(int borrowingId)
    {
        // TODO: Implement return book
        throw new NotImplementedException();
    }

    [HttpGet("borrowings/student/{studentId}")]
    public async Task<IActionResult> GetStudentBorrowings(int studentId)
    {
        // TODO: Implement get student borrowings
        throw new NotImplementedException();
    }

    [HttpGet("borrowings/overdue")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetOverdueBorrowings()
    {
        // TODO: Implement get overdue borrowings
        throw new NotImplementedException();
    }
}
