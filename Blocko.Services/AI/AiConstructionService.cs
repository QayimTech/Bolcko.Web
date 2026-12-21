using System;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;

namespace Blocko.Services.AI;

/// <summary>
/// Clean, extensible AI Construction & 3D BIM service (SOLID: DIP & SRP).
/// Uses Google Gemini Free Tier as primary provider with OpenRouter (DeepSeek/Qwen/Llama) fallback.
/// </summary>
public class AiConstructionService : IAiConstructionService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public AiConstructionService(IHttpClientFactory httpClientFactory, IConfiguration config)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
    }

    public async Task<AiBimResponse> GenerateBimAndBoqAsync(AiDesignRequest request, CancellationToken ct = default)
    {
        var systemPrompt = BuildSystemPrompt(request);
        var geminiKey = _config["AI:GeminiApiKey"] ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        var openRouterKey = _config["AI:OpenRouterApiKey"] ?? Environment.GetEnvironmentVariable("OPENROUTER_API_KEY");

        if (!string.IsNullOrWhiteSpace(geminiKey))
        {
            var res = await CallGeminiAsync(geminiKey, systemPrompt, request.Prompt, ct);
            if (res.Success) return res;
        }

        if (!string.IsNullOrWhiteSpace(openRouterKey))
        {
            var res = await CallOpenRouterAsync(openRouterKey, systemPrompt, request.Prompt, ct);
            if (res.Success) return res;
        }

        return new AiBimResponse
        {
            Success = false,
            ErrorMessage = "AI API key is not configured or providers are temporarily unavailable."
        };
    }

    private static string BuildSystemPrompt(AiDesignRequest req)
    {
        return $$"""
        You are BLOCKO AI Civil & Architectural Engineer.
        Given a user's building description (in Arabic or English) and target country ({{req.CountryCode}}),
        apply the official building code for that country (e.g. Jordanian Building Code for JO, Saudi Building Code SBC for SA, UAE Code for AE, etc.)
        and return ONLY a valid JSON object matching this exact schema (no markdown fences):
        {
          "buildingCodeName": "string",
          "engineeringSummary": "string (in {{req.Language}})",
          "site": { "landWidthMeters": 25, "landDepthMeters": 30, "sunAzimuthDegrees": 135, "windDirection": "NW" },
          "building": { "style": "modern|classic|l_shape|apartment", "widthMeters": 16, "depthMeters": 18, "floors": 2, "floorHeightMeters": 3.2, "slabSystem": "Ribbed|Solid|Flat", "slabThicknessMeters": 0.25 },
          "boqItems": [
            { "material": "string", "quantity": "string", "unit": "string", "codeRationale": "string (explain formula/code)" }
          ]
        }
        """;
    }

    private async Task<AiBimResponse> CallGeminiAsync(string apiKey, string systemPrompt, string userPrompt, CancellationToken ct)
    {
        try
        {
            var client = _httpClientFactory.CreateClient();
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={apiKey}";
            var payload = new
            {
                contents = new[]
                {
                    new { parts = new[] { new { text = $"{systemPrompt}\n\nUser Request: {userPrompt}" } } }
                },
                generationConfig = new { responseMimeType = "application/json" }
            };

            var resp = await client.PostAsync(url, new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"), ct);
            if (!resp.IsSuccessStatusCode) return new AiBimResponse { Success = false };

            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync(ct));
            var text = doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
            return ParseAiJson(text, "Google Gemini 2.5 Flash");
        }
        catch
        {
            return new AiBimResponse { Success = false };
        }
    }

    private async Task<AiBimResponse> CallOpenRouterAsync(string apiKey, string systemPrompt, string userPrompt, CancellationToken ct)
    {
        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
            var payload = new
            {
                model = "deepseek/deepseek-chat:free",
                messages = new[]
                {
                    new { role = "system", content = systemPrompt },
                    new { role = "user", content = userPrompt }
                }
            };

            var resp = await client.PostAsync("https://openrouter.ai/api/v1/chat/completions", new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"), ct);
            if (!resp.IsSuccessStatusCode) return new AiBimResponse { Success = false };

            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync(ct));
            var text = doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString();
            return ParseAiJson(text, "OpenRouter (DeepSeek Free)");
        }
        catch
        {
            return new AiBimResponse { Success = false };
        }
    }

    private static AiBimResponse ParseAiJson(string? rawText, string provider)
    {
        if (string.IsNullOrWhiteSpace(rawText)) return new AiBimResponse { Success = false };
        var clean = rawText.Trim().Trim('`').Replace("json\n", "").Trim();
        var parsed = JsonSerializer.Deserialize<AiBimResponse>(clean, JsonOpts);
        if (parsed == null) return new AiBimResponse { Success = false };
        parsed.Success = true;
        parsed.ProviderUsed = provider;
        return parsed;
    }
}
