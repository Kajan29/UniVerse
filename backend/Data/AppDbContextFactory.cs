using DotNetEnv;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace UniVerse.Api.Data;

public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        LoadEnvIfPresent();

        var configuration = BuildConfiguration();
        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();

        var mysqlEnabled = IsTrue(Environment.GetEnvironmentVariable("MYSQL"))
            || IsTrue(Environment.GetEnvironmentVariable("DB_USE_MYSQL"));
        var postgresEnabled = IsTrue(Environment.GetEnvironmentVariable("POSTGRES"))
            || IsTrue(Environment.GetEnvironmentVariable("POSTGRAS"))
            || IsTrue(Environment.GetEnvironmentVariable("DB_USE_POSTGRESQL"));

        if (mysqlEnabled && postgresEnabled)
        {
            throw new InvalidOperationException("Only one database provider can be enabled for design-time EF operations.");
        }

        var explicitConnectionString =
            Environment.GetEnvironmentVariable("DB_CONNECTION_STRING")
            ?? configuration.GetConnectionString("DefaultConnection");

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

        string connectionString;

        if (!string.IsNullOrWhiteSpace(explicitConnectionString))
        {
            connectionString = explicitConnectionString;
        }
        else if (postgresEnabled)
        {
            connectionString =
                $"Host={postgresDbHost ?? dbHost ?? "localhost"};Port={postgresDbPort ?? dbPort ?? "5432"};Database={postgresDbName ?? dbName ?? "universe_db"};Username={postgresDbUser ?? dbUser ?? "postgres"};Password={postgresDbPassword ?? dbPassword ?? "postgres"};";
        }
        else
        {
            connectionString =
                $"Server={mySqlDbHost ?? dbHost ?? "localhost"};Port={mySqlDbPort ?? dbPort ?? "3306"};Database={mySqlDbName ?? dbName ?? "universe_db"};User={mySqlDbUser ?? dbUser ?? "root"};Password={mySqlDbPassword ?? dbPassword ?? "root"};";
        }

        if (!mysqlEnabled && !postgresEnabled)
        {
            // Infer provider from connection string when env flags are absent.
            postgresEnabled =
                connectionString.Contains("Host=", StringComparison.OrdinalIgnoreCase)
                || connectionString.Contains("Username=", StringComparison.OrdinalIgnoreCase);
            mysqlEnabled = !postgresEnabled;
        }

        if (mysqlEnabled)
        {
            optionsBuilder.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString));
        }
        else
        {
            optionsBuilder.UseNpgsql(connectionString);
        }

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

    private static bool IsTrue(string? value)
    {
        return string.Equals(value, "true", StringComparison.OrdinalIgnoreCase)
            || value == "1"
            || string.Equals(value, "yes", StringComparison.OrdinalIgnoreCase)
            || string.Equals(value, "on", StringComparison.OrdinalIgnoreCase);
    }
}
