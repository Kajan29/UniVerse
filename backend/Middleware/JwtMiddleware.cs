using UniVerse.Api.Helpers;

namespace UniVerse.Api.Middleware;

public class JwtMiddleware
{
    private readonly RequestDelegate _next;
    private readonly JwtHelper _jwtHelper;

    public JwtMiddleware(RequestDelegate next, JwtHelper jwtHelper)
    {
        _next = next;
        _jwtHelper = jwtHelper;
    }

    public async Task Invoke(HttpContext context)
    {
        var token = context.Request.Headers["Authorization"]
            .FirstOrDefault()?.Split(" ").Last();

        if (token != null)
        {
            AttachUserToContext(context, token);
        }

        await _next(context);
    }

    private void AttachUserToContext(HttpContext context, string token)
    {
        try
        {
            var principal = _jwtHelper.ValidateToken(token);
            if (principal != null)
            {
                context.User = principal;
            }
        }
        catch
        {
            // Token validation failed - do nothing
        }
    }
}
