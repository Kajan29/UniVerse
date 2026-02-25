// TODO: Implement FeeRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Finance;

namespace UniVerse.Api.Repositories.Finance;

public class FeeRepository
{
    private readonly AppDbContext _context;

    public FeeRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for Fee
    public async Task<Fee?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Fee>> GetByStudentAsync(int studentId) => throw new NotImplementedException();
    public async Task<List<Fee>> GetPendingAsync() => throw new NotImplementedException();
    public async Task<List<Fee>> GetAllAsync() => throw new NotImplementedException();
    public async Task<Fee> CreateAsync(Fee fee) => throw new NotImplementedException();
    public async Task UpdateAsync(Fee fee) => throw new NotImplementedException();
}
