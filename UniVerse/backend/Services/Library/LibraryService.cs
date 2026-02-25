// TODO: Implement LibraryService
using UniVerse.Api.DTOs.Library;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Library;

public class LibraryService : ILibraryService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<BookDto>>> GetAllBooksAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<BookDto>> GetBookByIdAsync(int id)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<BookDto>> AddBookAsync(CreateBookDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<BookDto>> UpdateBookAsync(int id, CreateBookDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<BorrowingDto>> BorrowBookAsync(BorrowBookDto dto, int issuedById)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> ReturnBookAsync(int borrowingId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<BorrowingDto>>> GetStudentBorrowingsAsync(int studentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<BorrowingDto>>> GetOverdueBorrowingsAsync()
    {
        throw new NotImplementedException();
    }
}
