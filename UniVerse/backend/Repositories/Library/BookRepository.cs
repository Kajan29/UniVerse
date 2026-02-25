// TODO: Implement BookRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Library;

namespace UniVerse.Api.Repositories.Library;

public class BookRepository
{
    private readonly AppDbContext _context;

    public BookRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement CRUD operations for Book
    public async Task<Book?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<Book?> GetByISBNAsync(string isbn) => throw new NotImplementedException();
    public async Task<List<Book>> GetAllAsync() => throw new NotImplementedException();
    public async Task<List<Book>> SearchAsync(string query) => throw new NotImplementedException();
    public async Task<Book> CreateAsync(Book book) => throw new NotImplementedException();
    public async Task UpdateAsync(Book book) => throw new NotImplementedException();
    public async Task DeleteAsync(int id) => throw new NotImplementedException();
}
