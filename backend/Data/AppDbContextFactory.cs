using DotNetEnv;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.EntityFrameworkCore.Design;

namespace UniVerse.Api.Data;

public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        LoadEnvIfPresent();

        var configuration = BuildConfiguration();
        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        var databaseConfiguration = DatabaseConfiguration.Load(configuration);

        databaseConfiguration.Configure(optionsBuilder);

        return new AppDbContext(optionsBuilder.Options);
    }

    private static IConfigurationRoot BuildConfiguration()
    {
        return new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: true)
            .AddJsonFile("appsettings.Development.json", optional: true)
            .AddEnvironmentVariables()
            .Build();
    }

    private static void LoadEnvIfPresent()
    {
        var cwd = Directory.GetCurrentDirectory();
        var candidates = new[]
        {
            Path.Combine(cwd, ".env"),
            Path.Combine(cwd, "backend", ".env")
        };

        foreach (var path in candidates)
        {
            if (!File.Exists(path))
            {
                continue;
            }

            try
            {
                Env.Load(path);
                return;
            }
            catch
            {
                // Ignore invalid/partial env files and continue with fallback configuration sources.
            }
        }
    }
}
