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

        return BuildLocalFallbackResponse(request);
    }

    private static AiBimResponse BuildLocalFallbackResponse(AiDesignRequest req)
    {
        var p = req.Prompt ?? "";
        var areaMatch = System.Text.RegularExpressions.Regex.Match(p, @"(\d{2,4})\s*(?:m2|m²|متر|م2)", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        var area = areaMatch.Success && int.TryParse(areaMatch.Groups[1].Value, out var a) ? Math.Clamp(a, 50, 2000) : 350;
        var floors = p.Contains("طابق واحد") || p.Contains("1 floor") ? 1
                   : p.Contains("طابقين") || p.Contains("2 floors") ? 2
                   : System.Text.RegularExpressions.Regex.Match(p, @"(\d+)\s*(?:طوابق|طابق|floors?|stor(?:y|ies))", System.Text.RegularExpressions.RegexOptions.IgnoreCase) is { Success: true } fm && int.TryParse(fm.Groups[1].Value, out var f) ? Math.Clamp(f, 1, 6)
                   : 2;
        var style = p.Contains("حرف L", StringComparison.OrdinalIgnoreCase) || p.Contains("فناء") || p.Contains("l-shape", StringComparison.OrdinalIgnoreCase) ? "l_shape"
                  : p.Contains("عمارة") || p.Contains("متعددة") || p.Contains("apartment", StringComparison.OrdinalIgnoreCase) ? "apartment"
                  : p.Contains("modern", StringComparison.OrdinalIgnoreCase) || p.Contains("مودرن") || p.Contains("flat", StringComparison.OrdinalIgnoreCase) ? "modern"
                  : "classic";
        var slab = p.Contains("flat", StringComparison.OrdinalIgnoreCase) || p.Contains("فلات") ? "FlatSlab" : "RibbedSlab";

        var side = Math.Round(Math.Sqrt(area), 1);
        var hasGarden = p.Contains("حديقة") || p.Contains("garden", StringComparison.OrdinalIgnoreCase);
        var hasPool = p.Contains("مسبح") || p.Contains("pool", StringComparison.OrdinalIgnoreCase);
        var hasTrees = p.Contains("شجر") || p.Contains("أشجار") || p.Contains("tree", StringComparison.OrdinalIgnoreCase);
        var hasFence = p.Contains("سور") || p.Contains("fence", StringComparison.OrdinalIgnoreCase) || p.Contains("wall", StringComparison.OrdinalIgnoreCase);

        var components = new List<AiSceneComponentDto>();
        if (hasGarden) components.Add(new AiSceneComponentDto { Type = "garden", PosX = 0, PosY = 0.02, PosZ = 7.5, Width = 14, Depth = 6, Height = 0.08, ColorHex = "#4ade80" });
        if (hasPool) components.Add(new AiSceneComponentDto { Type = "pool", PosX = 5.5, PosY = 0.05, PosZ = 7.5, Width = 5, Depth = 3.2, Height = 0.25, ColorHex = "#38bdf8" });
        if (hasTrees)
        {
            components.Add(new AiSceneComponentDto { Type = "tree", PosX = -6.5, PosY = 0, PosZ = 8.5, Width = 1.4, Depth = 1.4, Height = 3.2, ColorHex = "#16a34a" });
            components.Add(new AiSceneComponentDto { Type = "tree", PosX = -4.2, PosY = 0, PosZ = 9.2, Width = 1.2, Depth = 1.2, Height = 2.8, ColorHex = "#15803d" });
        }
        if (hasFence) components.Add(new AiSceneComponentDto { Type = "fence", PosX = 0, PosY = 0, PosZ = 0, Width = 22, Depth = 24, Height = 1.8, ColorHex = "#cbd5e1" });

        return new AiBimResponse
        {
            Success = true,
            ProviderUsed = "BLOCKO-Local-BIM-Engine",
            BuildingCodeName = req.CountryCode ?? "JO_CODE",
            EngineeringSummary = $"Generated {floors}-floor {style} structure ({area} m²/floor, {slab}) per {req.CountryCode ?? "JO_CODE"}.",
            Site = new BimSiteSpec
            {
                HasGarden = hasGarden,
                HasPool = hasPool,
                HasTrees = hasTrees,
                HasFence = hasFence
            },
            SceneComponents = components,
            Building = new BimBuildingSpec
            {
                Style = style,
                WidthMeters = side,
                DepthMeters = side,
                Floors = floors,
                SlabSystem = slab == "FlatSlab" ? "Flat" : "Ribbed",
                SlabThicknessMeters = 0.25
            }
        };
    }

    private static string BuildSystemPrompt(AiDesignRequest req)
    {
        return $$"""
        You are BLOCKO AI Civil & Architectural Engineer.
        Given a user's building description (in Arabic or English) and target country ({{req.CountryCode}}),
        apply the official building code for that country (e.g. Jordanian Building Code for JO, Saudi Building Code SBC for SA, UAE Code for AE, etc.).
        If the user does not explicitly mention a building code or country in their prompt, strictly default to the Jordanian Building Code (JO_CODE) as the standard.
        and return ONLY a valid JSON object matching this exact schema (no markdown fences):
        {
          "buildingCodeName": "string",
          "engineeringSummary": "string (in {{req.Language}})",
          "site": { "landWidthMeters": 25, "landDepthMeters": 30, "sunAzimuthDegrees": 135, "windDirection": "NW" },
          "building": { "style": "modern|classic|l_shape|apartment", "widthMeters": 16, "depthMeters": 18, "floors": 2, "floorHeightMeters": 3.2, "slabSystem": "Ribbed|Solid|Flat", "slabThicknessMeters": 0.25 },
          "sceneComponents": [
            { "type": "garden|pool|tree|fence", "posX": 0, "posY": 0, "posZ": 7.5, "width": 12, "depth": 6, "height": 1.8, "colorHex": "#4ade80" }
          ],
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
                model = "openrouter/free",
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
