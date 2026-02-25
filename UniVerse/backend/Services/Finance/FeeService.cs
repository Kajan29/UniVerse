// TODO: Implement FeeService
using UniVerse.Api.DTOs.Finance;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Finance;

public class FeeService : IFeeService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<FeeDto>>> GetAllFeesAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<FeeDto>>> GetStudentFeesAsync(int studentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<FeeDto>> CreateFeeAsync(CreateFeeDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<PaymentDto>> MakePaymentAsync(CreatePaymentDto dto, int receivedById)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<PaymentDto>>> GetStudentPaymentsAsync(int studentId)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<List<FeeDto>>> GetPendingFeesAsync()
    {
        throw new NotImplementedException();
    }
}
