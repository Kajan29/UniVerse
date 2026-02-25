// TODO: Implement PaymentRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Finance;

namespace UniVerse.Api.Repositories.Finance;

public class PaymentRepository
{
    private readonly AppDbContext _context;

    public PaymentRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for Payment
    public async Task<Payment?> GetByIdAsync(int id) => throw new NotImplementedException();
    public async Task<List<Payment>> GetByStudentAsync(int studentId) => throw new NotImplementedException();
    public async Task<List<Payment>> GetByFeeAsync(int feeId) => throw new NotImplementedException();
    public async Task<Payment> CreateAsync(Payment payment) => throw new NotImplementedException();
}
