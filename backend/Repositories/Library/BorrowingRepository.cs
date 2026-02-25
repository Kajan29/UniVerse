// TODO: Implement BorrowingRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Library;

namespace UniVerse.Api.Repositories.Library;

public class BorrowingRepository
{
    private readonly AppDbContext _context;

    public BorrowingRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for Borrowing
    public async Task<Borrowing?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Borrowing>> GetByStudentAsync(int studentId) => throw new NotImplementedException();
    public async Task<List<Borrowing>> GetOverdueAsync() => throw new NotImplementedException();
    public async Task<Borrowing> CreateAsync(Borrowing borrowing) => throw new NotImplementedException();
    public async Task UpdateAsync(Borrowing borrowing) => throw new NotImplementedException();
    public async Task<int> GetActiveCountByStudentAsync(int studentId) => throw new NotImplementedException();
}
