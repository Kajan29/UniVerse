// TODO: Implement Program.cs - Main entry point for UniVerse API
// Configure services, middleware, and application startup

using UniVerse.Api.Data;
using UniVerse.Api.Services.SportsCity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// TODO: Add services to the container
builder.Services.AddControllers();

// Add SportsDbContext
builder.Services.AddDbContext<SportsDbContext>(options =>
    options.UseMySql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        new MySqlServerVersion(new Version(8, 0, 0))
    )
);

// Add Sports Services
builder.Services.AddScoped<ISportsService, SportsService>();
builder.Services.AddScoped<ITeamService, TeamService>();
builder.Services.AddScoped<IPlayerService, PlayerService>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthorization();
app.MapControllers();
app.Run();
