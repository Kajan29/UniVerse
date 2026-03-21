using UniVerse.Api.DTOs.Auth;

namespace UniVerse.Api.Services.Auth;

public interface IAuthService
{
    Task<ServiceResult<AuthResponseDto>> LoginAsync(LoginDto dto, string? ipAddress = null, string? userAgent = null);
    Task<ServiceResult<AuthResponseDto>> RegisterAsync(RegisterDto dto);
    Task<ServiceResult<AuthResponseDto>> RefreshTokenAsync(string refreshToken);
    Task<bool> RevokeTokenAsync(string refreshToken);
    Task<ServiceResult> ChangePasswordAsync(int userId, string userType, ChangePasswordDto dto);
    Task<ServiceResult> RequestPasswordChangeOtpAsync(int userId, string userType);
    Task<ServiceResult> VerifyPasswordChangeOtpAsync(int userId, string userType, string otpCode);
    Task<ServiceResult> ChangePasswordWithOtpAsync(int userId, string userType, ChangePasswordWithOtpDto dto);
    Task<ServiceResult> ForgotPasswordAsync(string email);
    Task<ServiceResult> VerifyResetOtpAsync(string email, string otpCode);
    Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto);
    Task<ServiceResult> VerifyEmailAsync(string token);
    Task<ServiceResult> ResendVerificationEmailAsync(string email);
}

public class ServiceResult<T>
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }

    public static ServiceResult<T> Ok(T data, string message = "Success")
        => new() { Success = true, Data = data, Message = message };
    public static ServiceResult<T> Fail(string message)
        => new() { Success = false, Message = message };
}

public class ServiceResult
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;

    public static ServiceResult Ok(string message = "Success")
        => new() { Success = true, Message = message };
    public static ServiceResult Fail(string message)
        => new() { Success = false, Message = message };
}
