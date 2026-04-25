using System.Text;
using DotNetEnv;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MySqlConnector;
using UniVerse.Api.Data;
using UniVerse.Api.Helpers;
using UniVerse.Api.Hubs;
using UniVerse.Api.Middleware;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services;
using UniVerse.Api.Services.Admin;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.EventManagement;
using UniVerse.Api.Services.Media;
using UniVerse.Api.Services.Notifications;
using UniVerse.Api.Services.SupportTickets;
using UniVerse.Api.Services.SportsCity;
using UniVerse.Api.Services.SportsCouncil;
using UniVerse.Api.Services.TeamManagement;
using UniVerse.Api.Repositories.SportsCouncil;
using UniVerse.Api.Services.Security;
using UniVerse.Api.Services.Profile;
using UniVerse.Api.Services.SportsHub;
using UniVerse.Api.Services.CricketLive;

// Load .env file if present
Env.Load();

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// ---- Configuration (env-first, falls back to appsettings) ----
var jwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET")
                ?? builder.Configuration["Jwt:Secret"]
                ?? throw new InvalidOperationException("JWT_SECRET is not configured. Set it in .env or appsettings.json.");
var jwtIssuer = Environment.GetEnvironmentVariable("JWT_ISSUER")
                ?? builder.Configuration["Jwt:Issuer"]
                ?? "UniVerseAPI";
var jwtAudience = Environment.GetEnvironmentVariable("JWT_AUDIENCE")
                  ?? builder.Configuration["Jwt:Audience"]
                  ?? "UniVerseClient";
var jwtExpiryMinutes = int.Parse(
    Environment.GetEnvironmentVariable("JWT_EXPIRY_MINUTES")
    ?? builder.Configuration["Jwt:ExpiryMinutes"]
    ?? "60");
var jwtRefreshDays = int.Parse(
    Environment.GetEnvironmentVariable("JWT_REFRESH_TOKEN_EXPIRY_DAYS")
    ?? builder.Configuration["Jwt:RefreshTokenExpiryDays"]
    ?? "7");

// ---- Database ----
var dbHost = Environment.GetEnvironmentVariable("DB_HOST");
var dbPort = Environment.GetEnvironmentVariable("DB_PORT");
var dbName = Environment.GetEnvironmentVariable("DB_NAME");
var dbUser = Environment.GetEnvironmentVariable("DB_USER");
var dbPassword = Environment.GetEnvironmentVariable("DB_PASSWORD");

var mySqlDbHost = Environment.GetEnvironmentVariable("MYSQL_DB_HOST");
var mySqlDbPort = Environment.GetEnvironmentVariable("MYSQL_DB_PORT");
var mySqlDbName = Environment.GetEnvironmentVariable("MYSQL_DB_NAME");
var mySqlDbUser = Environment.GetEnvironmentVariable("MYSQL_DB_USER");
var mySqlDbPassword = Environment.GetEnvironmentVariable("MYSQL_DB_PASSWORD");

var postgresDbHost = Environment.GetEnvironmentVariable("POSTGRES_DB_HOST");
var postgresDbPort = Environment.GetEnvironmentVariable("POSTGRES_DB_PORT");
var postgresDbName = Environment.GetEnvironmentVariable("POSTGRES_DB_NAME");
var postgresDbUser = Environment.GetEnvironmentVariable("POSTGRES_DB_USER");
var postgresDbPassword = Environment.GetEnvironmentVariable("POSTGRES_DB_PASSWORD");

static bool IsTrue(string? value)
{
    return string.Equals(value, "true", StringComparison.OrdinalIgnoreCase)
        || value == "1"
        || string.Equals(value, "yes", StringComparison.OrdinalIgnoreCase)
        || string.Equals(value, "on", StringComparison.OrdinalIgnoreCase);
}

var mysqlEnabled = IsTrue(Environment.GetEnvironmentVariable("MYSQL"))
    || IsTrue(Environment.GetEnvironmentVariable("DB_USE_MYSQL"));
var postgresEnabled = IsTrue(Environment.GetEnvironmentVariable("POSTGRES"))
    || IsTrue(Environment.GetEnvironmentVariable("POSTGRAS"))
    || IsTrue(Environment.GetEnvironmentVariable("DB_USE_POSTGRESQL"));

if (mysqlEnabled == postgresEnabled)
{
    throw new InvalidOperationException(
        "Exactly one database provider must be enabled. Set MYSQL=true and POSTGRES=false for MySQL, or MYSQL=false and POSTGRES=true for PostgreSQL.");
}

string connectionString;
var explicitConnectionString = Environment.GetEnvironmentVariable("DB_CONNECTION_STRING");

static string EnsureMySqlConnectionStringForDevelopment(string rawConnectionString)
{
    var builder = new MySqlConnectionStringBuilder(rawConnectionString);

    if (builder.SslMode == MySqlSslMode.Preferred)
    {
        builder.SslMode = MySqlSslMode.None;
    }

    if (!builder.AllowPublicKeyRetrieval)
    {
        builder.AllowPublicKeyRetrieval = true;
    }

    return builder.ConnectionString;
}

if (!string.IsNullOrWhiteSpace(explicitConnectionString))
{
    connectionString = mysqlEnabled
        ? EnsureMySqlConnectionStringForDevelopment(explicitConnectionString)
        : explicitConnectionString;
}
else
{
    if (mysqlEnabled)
    {
        connectionString = EnsureMySqlConnectionStringForDevelopment(
            $"Server={mySqlDbHost ?? dbHost ?? "localhost"};Port={mySqlDbPort ?? dbPort ?? "3306"};Database={mySqlDbName ?? dbName ?? "universe_db"};User={mySqlDbUser ?? dbUser ?? "root"};Password={mySqlDbPassword ?? dbPassword ?? "root"};");
    }
    else
    {
        connectionString = $"Host={postgresDbHost ?? dbHost ?? "localhost"};Port={postgresDbPort ?? dbPort ?? "5432"};Database={postgresDbName ?? dbName ?? "universe_db"};Username={postgresDbUser ?? dbUser ?? "postgres"};Password={postgresDbPassword ?? dbPassword ?? "postgres"};";
    }
}

builder.Services.AddDbContextPool<AppDbContext>(options =>
{
    if (mysqlEnabled)
    {
        options.UseMySql(connectionString, new MySqlServerVersion(new Version(8, 0, 36)));
    }
    else
    {
        options.UseNpgsql(connectionString);
    }
});

// ---- JWT Helper ----
var jwtHelper = new JwtHelper(jwtSecret, jwtIssuer, jwtAudience, jwtExpiryMinutes, jwtRefreshDays);
builder.Services.AddSingleton(jwtHelper);
builder.Services.AddMemoryCache();

// ---- Authentication ----
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            // Allow SignalR clients to send JWT in query string when using WebSockets.
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;

            if (!string.IsNullOrWhiteSpace(accessToken) && path.StartsWithSegments("/hubs/notifications"))
            {
                context.Token = accessToken;
            }

            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization();

// ---- Repositories ----
builder.Services.AddScoped<UserRepository>();
builder.Services.AddScoped<AdminRepository>();
builder.Services.AddScoped<RefreshTokenRepository>();
builder.Services.AddScoped<LoginLogRepository>();
builder.Services.AddScoped<ActivityLogRepository>();
builder.Services.AddScoped<ISportsCouncilRepository, SportsCouncilRepository>();

// ---- Services ----
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IEmailValidationService, EmailValidationService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<ISecurityService, SecurityService>();
builder.Services.AddScoped<ILoginAttemptTrackingService, LoginAttemptTrackingService>();
builder.Services.AddScoped<IExcelImportService, ExcelImportService>();
builder.Services.AddScoped<IUserManagementService, UserManagementService>();
builder.Services.AddScoped<IClubManagementService, ClubManagementService>();
builder.Services.AddScoped<IEventManagementService, EventManagementService>();

var cloudName = Environment.GetEnvironmentVariable("CLOUDINARY_CLOUD_NAME")
                ?? builder.Configuration["Cloudinary:CloudName"];
var apiKey = Environment.GetEnvironmentVariable("CLOUDINARY_API_KEY")
             ?? builder.Configuration["Cloudinary:ApiKey"];
var apiSecret = Environment.GetEnvironmentVariable("CLOUDINARY_API_SECRET")
                ?? builder.Configuration["Cloudinary:ApiSecret"];

if (string.IsNullOrWhiteSpace(cloudName) || string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(apiSecret))
{
    throw new InvalidOperationException("Cloudinary is required. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.");
}

builder.Services.Configure<CloudinarySettings>(options =>
{
    options.CloudName = cloudName!;
    options.ApiKey = apiKey!;
    options.ApiSecret = apiSecret!;
});
builder.Services.AddScoped<ICloudinaryMediaService, CloudinaryMediaService>();
builder.Services.AddScoped<IMediaGalleryService, MediaGalleryService>();
builder.Services.AddScoped<IMediaMemberService, MediaMemberService>();
builder.Services.AddScoped<IAiPosterPromptBuilder, AiPosterPromptBuilder>();
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<IDatabaseSeederService, DatabaseSeederService>();
builder.Services.AddScoped<UniVerse.Api.Services.HeroBuilder.IHeroLayoutService, UniVerse.Api.Services.HeroBuilder.HeroLayoutService>();
builder.Services.AddHttpClient<IStudyRoomTemplateService, StudyRoomTemplateService>();
builder.Services.AddHttpClient<IAiSupportTicketIntakeService, AiSupportTicketIntakeService>();
builder.Services.AddHttpClient<IAiSupportTicketResponseService, AiSupportTicketResponseService>();
builder.Services.AddHttpClient<IAiPosterGenerationService, AiPosterGenerationService>();

// ---- Controllers ----
builder.Services.AddControllers();
builder.Services.AddSignalR();

// Add Sports Services
builder.Services.AddScoped<ISportsService, SportsService>();
builder.Services.AddScoped<UniVerse.Api.Services.SportsCity.ITeamService, UniVerse.Api.Services.SportsCity.TeamService>();
builder.Services.AddScoped<IPlayerService, PlayerService>();

// Add Sports Booking Repositories
builder.Services.AddScoped<UniVerse.Api.Repositories.SportsBooking.FacilityRepository>();
builder.Services.AddScoped<UniVerse.Api.Repositories.SportsBooking.BookingRepository>();

// Add Sports Booking Services
builder.Services.AddScoped<UniVerse.Api.Services.SportsBooking.IFacilityService, UniVerse.Api.Services.SportsBooking.FacilityService>();
builder.Services.AddScoped<UniVerse.Api.Services.SportsBooking.IBookingService, UniVerse.Api.Services.SportsBooking.BookingService>();

// Add Sports City Services
builder.Services.AddScoped<IStudentPointsService, StudentPointsService>();
builder.Services.AddScoped<IStudentSportPointsService, StudentSportPointsService>();
builder.Services.AddScoped<IFacilityBookingService, FacilityBookingService>();
builder.Services.AddScoped<ISportsCouncilService, SportsCouncilService>();
builder.Services.AddScoped<ISportsHubService, SportsHubService>();
builder.Services.Configure<CricketApiOptions>(builder.Configuration.GetSection(CricketApiOptions.SectionName));
builder.Services.PostConfigure<CricketApiOptions>(options =>
{
    var envApiKey = Environment.GetEnvironmentVariable("CRICKET_API_KEY");
    var envBaseUrl = Environment.GetEnvironmentVariable("CRICKET_API_BASE_URL");

    if (!string.IsNullOrWhiteSpace(envApiKey))
    {
        options.ApiKey = envApiKey;
    }

    if (!string.IsNullOrWhiteSpace(envBaseUrl))
    {
        options.BaseUrl = envBaseUrl;
    }
});
builder.Services.AddHttpClient<ICricketApiClient, CricketApiClient>((sp, client) =>
{
    var options = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<CricketApiOptions>>().Value;
    client.BaseAddress = new Uri(options.BaseUrl);
    client.Timeout = TimeSpan.FromSeconds(Math.Max(5, options.TimeoutSeconds));
});
builder.Services.AddScoped<ICricketLiveService, CricketLiveService>();

// Team Management services
builder.Services.AddScoped<ITeamManagementAccessService, TeamManagementAccessService>();
builder.Services.AddScoped<UniVerse.Api.Services.TeamManagement.ITeamService, UniVerse.Api.Services.TeamManagement.TeamService>();
builder.Services.AddScoped<IMatchService, MatchService>();
builder.Services.AddScoped<UniVerse.Api.Services.TeamManagement.IBookingService, UniVerse.Api.Services.TeamManagement.BookingService>();
builder.Services.AddScoped<IPointsService, PointsService>();
builder.Services.AddScoped<IJoinRequestService, JoinRequestService>();
builder.Services.AddScoped<IAnnouncementService, AnnouncementService>();
builder.Services.AddScoped<IUserProfileService, UserProfileService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        var frontendUrl = Environment.GetEnvironmentVariable("FRONTEND_URL")
                          ?? builder.Configuration["App:FrontendUrl"]
                          ?? "http://localhost:5173";
        policy.WithOrigins(
                frontendUrl,
                "http://localhost:3000"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "UniVerse API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Description = "Enter your JWT token"
    });
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                {
                    Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// ---- Middleware Pipeline ----
app.UseMiddleware<RateLimitingMiddleware>();
app.UseMiddleware<ErrorHandlerMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!string.IsNullOrWhiteSpace(app.Environment.WebRootPath) && Directory.Exists(app.Environment.WebRootPath))
{
    app.UseStaticFiles();
}
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseMiddleware<JwtMiddleware>();
app.UseAuthorization();
app.MapControllers();
app.MapHub<NotificationHub>("/hubs/notifications");

// ---- Database Seeding (run before accepting requests) ----
using (var scope = app.Services.CreateScope())
{
    var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("StartupSeeder");
    try
    {
        var seeder = scope.ServiceProvider.GetRequiredService<IDatabaseSeederService>();
        await seeder.SeedAsync();
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Database seeding failed during startup.");
    }
}

app.Run();
