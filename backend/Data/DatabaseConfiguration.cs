using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MySqlConnector;
using Pomelo.EntityFrameworkCore.MySql.Infrastructure;
using System.Text.RegularExpressions;

namespace UniVerse.Api.Data;

public enum DatabaseProvider
{
    MySql,
    PostgreSql
}

public sealed record DatabaseConfigurationResult(
    DatabaseProvider Provider,
    string ConnectionString,
    Version MySqlServerVersion)
{
    public void Configure(DbContextOptionsBuilder optionsBuilder)
    {
        if (Provider == DatabaseProvider.MySql)
        {
            optionsBuilder.UseMySql(
                ConnectionString,
                new MySqlServerVersion(MySqlServerVersion),
                mySqlOptions => mySqlOptions.EnableRetryOnFailure());
            return;
        }

        optionsBuilder.UseNpgsql(ConnectionString);
    }
}

public static class DatabaseConfiguration
{
    private static readonly Version DefaultMySqlServerVersion = new(8, 0, 36);

    public static DatabaseConfigurationResult Load(IConfiguration configuration)
    {
        var mysqlEnabled = IsTrue(Environment.GetEnvironmentVariable("MYSQL"))
            || IsTrue(Environment.GetEnvironmentVariable("DB_USE_MYSQL"));
        var postgresEnabled = IsTrue(Environment.GetEnvironmentVariable("POSTGRES"))
            || IsTrue(Environment.GetEnvironmentVariable("POSTGRAS"))
            || IsTrue(Environment.GetEnvironmentVariable("DB_USE_POSTGRESQL"));

        if (mysqlEnabled && postgresEnabled)
        {
            throw new InvalidOperationException(
                "Only one database provider can be enabled. Set MYSQL=true and POSTGRES=false for MySQL, or MYSQL=false and POSTGRES=true for PostgreSQL.");
        }

        var explicitConnectionString = Environment.GetEnvironmentVariable("DB_CONNECTION_STRING");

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

        var hasDatabaseEnvironmentOverrides =
            !string.IsNullOrWhiteSpace(dbHost)
            || !string.IsNullOrWhiteSpace(dbPort)
            || !string.IsNullOrWhiteSpace(dbName)
            || !string.IsNullOrWhiteSpace(dbUser)
            || !string.IsNullOrWhiteSpace(dbPassword)
            || !string.IsNullOrWhiteSpace(mySqlDbHost)
            || !string.IsNullOrWhiteSpace(mySqlDbPort)
            || !string.IsNullOrWhiteSpace(mySqlDbName)
            || !string.IsNullOrWhiteSpace(mySqlDbUser)
            || !string.IsNullOrWhiteSpace(mySqlDbPassword)
            || !string.IsNullOrWhiteSpace(postgresDbHost)
            || !string.IsNullOrWhiteSpace(postgresDbPort)
            || !string.IsNullOrWhiteSpace(postgresDbName)
            || !string.IsNullOrWhiteSpace(postgresDbUser)
            || !string.IsNullOrWhiteSpace(postgresDbPassword)
            || mysqlEnabled
            || postgresEnabled;

        string connectionString;

        if (!string.IsNullOrWhiteSpace(explicitConnectionString))
        {
            connectionString = explicitConnectionString;
        }
        else if (hasDatabaseEnvironmentOverrides && postgresEnabled)
        {
            connectionString =
                $"Host={postgresDbHost ?? dbHost ?? "localhost"};Port={postgresDbPort ?? dbPort ?? "5432"};Database={postgresDbName ?? dbName ?? "universe_db"};Username={postgresDbUser ?? dbUser ?? "postgres"};Password={postgresDbPassword ?? dbPassword ?? "postgres"};";
        }
        else if (hasDatabaseEnvironmentOverrides)
        {
            var mySqlHost = mySqlDbHost ?? dbHost ?? "localhost";
            var mySqlPort = mySqlDbPort ?? dbPort ?? "3306";
            var mySqlDatabase = mySqlDbName ?? dbName ?? "universe_db";
            var mySqlUser = mySqlDbUser ?? dbUser ?? "root";
            var mySqlPassword = mySqlDbPassword ?? dbPassword ?? "root";
            var mySqlSslMode = ResolveMySqlSslMode(configuration, mySqlHost);

            connectionString =
                BuildMySqlConnectionString(mySqlHost, mySqlPort, mySqlDatabase, mySqlUser, mySqlPassword, mySqlSslMode);
        }
        else
        {
            connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? $"Server=localhost;Port=3306;Database=universe_db;User=root;Password=root;";
        }

        if (!mysqlEnabled && !postgresEnabled)
        {
            postgresEnabled =
                connectionString.Contains("Host=", StringComparison.OrdinalIgnoreCase)
                || connectionString.Contains("Username=", StringComparison.OrdinalIgnoreCase);
            mysqlEnabled = !postgresEnabled;
        }

        var provider = postgresEnabled ? DatabaseProvider.PostgreSql : DatabaseProvider.MySql;
        if (provider == DatabaseProvider.MySql)
        {
            connectionString = NormalizeMySqlConnectionString(connectionString, configuration);
        }

        var mySqlServerVersion = ResolveMySqlServerVersion(configuration);

        return new DatabaseConfigurationResult(provider, connectionString, mySqlServerVersion);
    }

    private static Version ResolveMySqlServerVersion(IConfiguration configuration)
    {
        var configuredVersion =
            Environment.GetEnvironmentVariable("MYSQL_SERVER_VERSION")
            ?? Environment.GetEnvironmentVariable("DB_SERVER_VERSION")
            ?? configuration["Database:MySqlServerVersion"];

        if (string.IsNullOrWhiteSpace(configuredVersion))
        {
            return DefaultMySqlServerVersion;
        }

        var normalizedVersion = NormalizeVersion(configuredVersion);
        if (Version.TryParse(normalizedVersion, out var parsedVersion))
        {
            return parsedVersion;
        }

        return DefaultMySqlServerVersion;
    }

    private static string? ResolveMySqlSslMode(IConfiguration configuration, string host)
    {
        var configuredSslMode =
            Environment.GetEnvironmentVariable("MYSQL_SSL_MODE")
            ?? Environment.GetEnvironmentVariable("DB_SSL_MODE")
            ?? configuration["Database:MySqlSslMode"];

        if (!string.IsNullOrWhiteSpace(configuredSslMode))
        {
            return configuredSslMode;
        }

        return IsLocalHost(host) ? "None" : null;
    }

    private static string BuildMySqlConnectionString(
        string host,
        string port,
        string database,
        string user,
        string password,
        string? sslMode)
    {
        var builder = new MySqlConnectionStringBuilder
        {
            Server = host,
            Port = uint.TryParse(port, out var parsedPort) ? parsedPort : 3306,
            Database = database,
            UserID = user,
            Password = password
        };

        if (!string.IsNullOrWhiteSpace(sslMode)
            && Enum.TryParse<MySqlSslMode>(sslMode, ignoreCase: true, out var parsedSslMode))
        {
            builder.SslMode = parsedSslMode;
        }

        return builder.ConnectionString;
    }

    private static string NormalizeMySqlConnectionString(string connectionString, IConfiguration configuration)
    {
        var builder = new MySqlConnectionStringBuilder(connectionString);
        var rawConnectionString = connectionString ?? string.Empty;
        var hasExplicitSslMode = HasConnectionStringKey(rawConnectionString, "SslMode", "Ssl Mode");
        var hasExplicitAllowPublicKeyRetrieval = HasConnectionStringKey(
            rawConnectionString,
            "AllowPublicKeyRetrieval",
            "Allow Public Key Retrieval");

        if (!hasExplicitSslMode)
        {
            var resolvedSslMode = ResolveMySqlSslMode(configuration, builder.Server);
            if (!string.IsNullOrWhiteSpace(resolvedSslMode)
                && Enum.TryParse<MySqlSslMode>(resolvedSslMode, ignoreCase: true, out var parsedSslMode))
            {
                builder.SslMode = parsedSslMode;
            }
        }

        if (!hasExplicitAllowPublicKeyRetrieval)
        {
            var allowPublicKeyRetrieval = ResolveMySqlAllowPublicKeyRetrieval(configuration, builder.Server, builder.SslMode);
            if (allowPublicKeyRetrieval.HasValue)
            {
                builder.AllowPublicKeyRetrieval = allowPublicKeyRetrieval.Value;
            }
        }

        return builder.ConnectionString;
    }

    private static bool? ResolveMySqlAllowPublicKeyRetrieval(
        IConfiguration configuration,
        string host,
        MySqlSslMode sslMode)
    {
        var configuredAllowPublicKeyRetrieval =
            Environment.GetEnvironmentVariable("MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL")
            ?? Environment.GetEnvironmentVariable("DB_ALLOW_PUBLIC_KEY_RETRIEVAL")
            ?? configuration["Database:MySqlAllowPublicKeyRetrieval"];

        if (!string.IsNullOrWhiteSpace(configuredAllowPublicKeyRetrieval))
        {
            return IsTrue(configuredAllowPublicKeyRetrieval);
        }

        var usesInsecureLocalConnection =
            IsLocalHost(host)
            && (sslMode == MySqlSslMode.None || sslMode == MySqlSslMode.Preferred);

        return usesInsecureLocalConnection ? true : null;
    }

    private static bool HasConnectionStringKey(string connectionString, params string[] keyVariants)
    {
        return keyVariants.Any(key =>
            connectionString.Contains($"{key}=", StringComparison.OrdinalIgnoreCase));
    }

    private static string NormalizeVersion(string value)
    {
        var match = Regex.Match(value, @"\d+(\.\d+){0,3}");
        return match.Success ? match.Value : value;
    }

    private static bool IsLocalHost(string host)
    {
        return host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
            || host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase)
            || host.Equals("::1", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsTrue(string? value)
    {
        return string.Equals(value, "true", StringComparison.OrdinalIgnoreCase)
            || value == "1"
            || string.Equals(value, "yes", StringComparison.OrdinalIgnoreCase)
            || string.Equals(value, "on", StringComparison.OrdinalIgnoreCase);
    }
}
