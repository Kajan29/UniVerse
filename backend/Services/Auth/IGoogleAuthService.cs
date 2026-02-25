// TODO: Implement IGoogleAuthService interface
using UniVerse.Api.DTOs.Auth;

namespace UniVerse.Api.Services.Auth;

public interface IGoogleAuthService
{
    Task<ServiceResult<AuthResponseDto>> AuthenticateWithGoogleAsync(string idToken);
}
