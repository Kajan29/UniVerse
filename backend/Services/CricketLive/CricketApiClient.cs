using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;

namespace UniVerse.Api.Services.CricketLive;

public class CricketApiClient : ICricketApiClient
{
    private readonly HttpClient _httpClient;
    private readonly CricketApiOptions _options;
    private readonly ILogger<CricketApiClient> _logger;

    public CricketApiClient(
        HttpClient httpClient,
        IOptions<CricketApiOptions> options,
        ILogger<CricketApiClient> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public Task<JsonDocument> GetLiveMatchesRawAsync(CancellationToken cancellationToken = default)
    {
        return GetAsync(
            _options.LiveMatchesEndpoint,
            new Dictionary<string, string?>
            {
                ["offset"] = "0"
            },
            cancellationToken);
    }

    public Task<JsonDocument> GetMatchDetailsRawAsync(string matchId, CancellationToken cancellationToken = default)
    {
        return GetAsync(
            _options.MatchDetailsEndpoint,
            new Dictionary<string, string?>
            {
                ["id"] = matchId
            },
            cancellationToken);
    }

    public Task<JsonDocument> GetUpcomingMatchesRawAsync(CancellationToken cancellationToken = default)
    {
        return GetAsync(
            _options.UpcomingMatchesEndpoint,
            new Dictionary<string, string?>
            {
                ["offset"] = "0"
            },
            cancellationToken);
    }

    public Task<JsonDocument> SearchTeamsRawAsync(string query, CancellationToken cancellationToken = default)
    {
        return GetAsync(
            _options.TeamsSearchEndpoint,
            new Dictionary<string, string?>
            {
                ["search"] = query,
                ["offset"] = "0"
            },
            cancellationToken);
    }

    public Task<JsonDocument> SearchPlayersRawAsync(string query, CancellationToken cancellationToken = default)
    {
        return GetAsync(
            _options.PlayersSearchEndpoint,
            new Dictionary<string, string?>
            {
                ["search"] = query,
                ["offset"] = "0"
            },
            cancellationToken);
    }

    private async Task<JsonDocument> GetAsync(
        string endpoint,
        IDictionary<string, string?> query,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            throw new InvalidOperationException(
                "Cricket API key is missing. Set CRICKET_API_KEY in backend/.env or CricketApi:ApiKey in appsettings.");
        }

        var cleanedEndpoint = endpoint.TrimStart('/');
        var requestQuery = new Dictionary<string, string?>(query, StringComparer.OrdinalIgnoreCase)
        {
            [_options.ApiKeyQueryName] = _options.ApiKey
        };

        var requestPath = QueryHelpers.AddQueryString(cleanedEndpoint, requestQuery);

        using var request = new HttpRequestMessage(HttpMethod.Get, requestPath);

        if (!string.IsNullOrWhiteSpace(_options.ApiKeyHeaderName))
        {
            request.Headers.TryAddWithoutValidation(_options.ApiKeyHeaderName, _options.ApiKey);
        }

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var payload = await response.Content.ReadAsStringAsync(cancellationToken);

        if (response.StatusCode == HttpStatusCode.TooManyRequests)
        {
            throw new InvalidOperationException("Cricket API rate limit reached. Please retry in a moment.");
        }

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning(
                "Cricket API request failed for endpoint {Endpoint}. Status {StatusCode}. Body: {Body}",
                endpoint,
                (int)response.StatusCode,
                payload);

            throw new InvalidOperationException("Failed to fetch data from Cricket API.");
        }

        JsonDocument doc;

        try
        {
            doc = JsonDocument.Parse(payload);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "Invalid JSON received from cricket API endpoint {Endpoint}", endpoint);
            throw new InvalidOperationException("Cricket API returned invalid response format.");
        }

        ValidatePayload(doc.RootElement);
        return doc;
    }

    private static void ValidatePayload(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object)
        {
            throw new InvalidOperationException("Cricket API returned unexpected payload type.");
        }

        if (root.TryGetProperty("status", out var statusElement)
            && statusElement.ValueKind == JsonValueKind.String)
        {
            var status = statusElement.GetString();
            if (string.Equals(status, "failure", StringComparison.OrdinalIgnoreCase)
                || string.Equals(status, "error", StringComparison.OrdinalIgnoreCase))
            {
                var reason = root.TryGetProperty("reason", out var reasonElement)
                    ? reasonElement.GetString()
                    : "Cricket API reported a failure.";

                throw new InvalidOperationException(reason ?? "Cricket API reported a failure.");
            }
        }
    }
}
