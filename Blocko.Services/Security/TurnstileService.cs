using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;

namespace Blocko.Services.Security;

public interface ITurnstileService
{
    Task<bool> VerifyTokenAsync(string? token, string? remoteIp = null, CancellationToken ct = default);
}

public class TurnstileService : ITurnstileService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;

    public TurnstileService(IHttpClientFactory httpClientFactory, IConfiguration config)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
    }

    public async Task<bool> VerifyTokenAsync(string? token, string? remoteIp = null, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(token)) return false;

        var secret = _config["Turnstile:SecretKey"] ?? Environment.GetEnvironmentVariable("TURNSTILE_SECRET_KEY");
        if (string.IsNullOrWhiteSpace(secret)) return true; // Fail-open only if secret is not configured

        try
        {
            var client = _httpClientFactory.CreateClient();
            var form = new Dictionary<string, string>
            {
                ["secret"] = secret,
                ["response"] = token
            };
            if (!string.IsNullOrWhiteSpace(remoteIp))
            {
                form["remoteip"] = remoteIp;
            }

            var resp = await client.PostAsync("https://challenges.cloudflare.com/turnstile/v0/siteverify", new FormUrlEncodedContent(form), ct);
            if (!resp.IsSuccessStatusCode) return false;

            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync(ct));
            return doc.RootElement.TryGetProperty("success", out var successEl) && successEl.GetBoolean();
        }
        catch
        {
            return false;
        }
    }
}
