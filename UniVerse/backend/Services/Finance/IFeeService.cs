// TODO: Implement IFeeService interface
using UniVerse.Api.DTOs.Finance;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Finance;

public interface IFeeService
{
    Task<ServiceResult<List<FeeDto>>> GetAllFeesAsync();
    Task<ServiceResult<List<FeeDto>>> GetStudentFeesAsync(int studentId);
    Task<ServiceResult<FeeDto>> CreateFeeAsync(CreateFeeDto dto);
    Task<ServiceResult<PaymentDto>> MakePaymentAsync(CreatePaymentDto dto, int receivedById);
    Task<ServiceResult<List<PaymentDto>>> GetStudentPaymentsAsync(int studentId);
    Task<ServiceResult<List<FeeDto>>> GetPendingFeesAsync();
}
