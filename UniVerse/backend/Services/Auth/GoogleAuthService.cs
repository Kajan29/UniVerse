// TODO: Implement GoogleAuthService
using UniVerse.Api.DTOs.Auth;

namespace UniVerse.Api.Services.Auth;

public class GoogleAuthService : IGoogleAuthService
{
    // TODO: Inject dependencies

    public async Task<ServiceResult<AuthResponseDto>> AuthenticateWithGoogleAsync(string idToken)
    {
        // TODO: Implement Google OAuth authentication
        throw new NotImplementedException();
    }
}
