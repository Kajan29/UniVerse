using UniVerse.Api.DTOs.Auth;

namespace UniVerse.Api.Services.Auth;

public interface IGoogleAuthService
{
    Task<ServiceResult<AuthResponseDto>> AuthenticateWithGoogleAsync(GoogleAuthDto dto);
}
