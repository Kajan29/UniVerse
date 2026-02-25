// TODO: Implement ILibraryService interface
using UniVerse.Api.DTOs.Library;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Library;

public interface ILibraryService
{
    Task<ServiceResult<List<BookDto>>> GetAllBooksAsync();
    Task<ServiceResult<BookDto>> GetBookByIdAsync(int id);
    Task<ServiceResult<BookDto>> AddBookAsync(CreateBookDto dto);
    Task<ServiceResult<BookDto>> UpdateBookAsync(int id, CreateBookDto dto);
    Task<ServiceResult<BorrowingDto>> BorrowBookAsync(BorrowBookDto dto, int issuedById);
    Task<ServiceResult> ReturnBookAsync(int borrowingId);
    Task<ServiceResult<List<BorrowingDto>>> GetStudentBorrowingsAsync(int studentId);
    Task<ServiceResult<List<BorrowingDto>>> GetOverdueBorrowingsAsync();
}
