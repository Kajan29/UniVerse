using System.Text;
using DotNetEnv;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using UniVerse.Api.Data;
using UniVerse.Api.Helpers;
using UniVerse.Api.Middleware;
using UniVerse.Api.Repositories;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services;
using UniVerse.Api.Services.Admin;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.EventManagement;
using UniVerse.Api.Services.Media;
using UniVerse.Api.Services.SupportTickets;
using UniVerse.Api.Services.SportsCity;
using UniVerse.Api.Services.SportsCouncil;
using UniVerse.Api.Repositories.SportsCouncil;
using UniVerse.Api.Services.Security;
using UniVerse.Api.Services.Profile;

// Load .env file if present
Env.Load();

var builder = WebApplication.CreateBuilder(args);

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

string connectionString;
if (dbHost != null || dbUser != null || dbPassword != null)
{
    connectionString = $"Server={dbHost ?? "localhost"};Port={dbPort ?? "3306"};Database={dbName ?? "universe_db"};User={dbUser ?? "root"};Password={dbPassword ?? "root"};";
}
else
{
    connectionString = Environment.GetEnvironmentVariable("DB_CONNECTION_STRING")
                       ?? builder.Configuration.GetConnectionString("DefaultConnection")
                       ?? "Server=localhost;Port=3306;Database=universe_db;User=root;Password=root;";
}

builder.Services.AddDbContextPool<AppDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

// ---- JWT Helper ----
var jwtHelper = new JwtHelper(jwtSecret, jwtIssuer, jwtAudience, jwtExpiryMinutes, jwtRefreshDays);
builder.Services.AddSingleton(jwtHelper);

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
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<IDatabaseSeederService, DatabaseSeederService>();
builder.Services.AddScoped<UniVerse.Api.Services.HeroBuilder.IHeroLayoutService, UniVerse.Api.Services.HeroBuilder.HeroLayoutService>();
builder.Services.AddHttpClient<IStudyRoomTemplateService, StudyRoomTemplateService>();
builder.Services.AddHttpClient<IAiSupportTicketResponseService, AiSupportTicketResponseService>();

// ---- Controllers ----
builder.Services.AddControllers();

// Add SportsDbContext
builder.Services.AddDbContext<SportsDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString))
);

// Add Sports Services
builder.Services.AddScoped<ISportsService, SportsService>();
builder.Services.AddScoped<ITeamService, TeamService>();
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

app.UseStaticFiles();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseMiddleware<JwtMiddleware>();
app.UseAuthorization();
app.MapControllers();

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
        throw;
    }
}

app.Run();
