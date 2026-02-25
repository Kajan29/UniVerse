// TODO: Implement Program.cs - Main entry point for UniVerse API
// Configure services, middleware, and application startup

using UniVerse.Api.Data;

var builder = WebApplication.CreateBuilder(args);

// TODO: Add services to the container
builder.Services.AddControllers();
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
