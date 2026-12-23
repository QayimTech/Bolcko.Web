using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Blocko.Services.AI;

/// <summary>
/// Clean, extensible AI Construction & 3D BIM service (SOLID: DIP & SRP).
/// Primary: Google Gemini 3 cascade. Secondary: OpenRouter NVIDIA Nemotron free cascade.
/// Enriches every AI design with deterministic Jordanian Building Code (JO_CODE) BOQ quantities.
/// </summary>
public class AiConstructionService : IAiConstructionService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<AiConstructionService> _logger;

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly string[] GeminiModels =
    [
        "gemini-3-flash-preview",
        "gemini-flash-lite-latest",
        "gemini-3.5-flash-lite"
    ];

    private static readonly string[] OpenRouterModels =
    [
        "nvidia/nemotron-3.5-lightning:free",
        "nvidia/nemotron-3-ultra-550b-a55b:free"
    ];

    public AiConstructionService(IHttpClientFactory httpClientFactory, IConfiguration config, ILogger<AiConstructionService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    public async Task<AiBimResponse> GenerateBimAndBoqAsync(AiDesignRequest request, CancellationToken ct = default)
    {
        var systemPrompt = BuildSystemPrompt(request);
        var geminiKey = _config["AI:GeminiApiKey"] ?? _config["Gemini:ApiKey"] ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        var openRouterKey = _config["AI:OpenRouterApiKey"] ?? _config["OpenRouter:ApiKey"] ?? Environment.GetEnvironmentVariable("OPENROUTER_API_KEY");

        if (!string.IsNullOrWhiteSpace(geminiKey))
        {
            var res = await CallGeminiAsync(geminiKey, systemPrompt, request.Prompt, ct);
            if (res.Success)
            {
                NormalizeAndEnrichResponse(res, request);
                return res;
            }
            _logger.LogWarning("All Gemini models failed, falling back to OpenRouter Nemotron.");
        }
        else
        {
            _logger.LogWarning("AI:GeminiApiKey / Gemini:ApiKey is missing.");
        }

        if (!string.IsNullOrWhiteSpace(openRouterKey))
        {
            var res = await CallOpenRouterAsync(openRouterKey, systemPrompt, request.Prompt, ct);
            if (res.Success)
            {
                NormalizeAndEnrichResponse(res, request);
                return res;
            }
            _logger.LogWarning("All OpenRouter Nemotron models failed, falling back to Local Parametric Engine.");
        }
        else
        {
            _logger.LogWarning("AI:OpenRouterApiKey / OpenRouter:ApiKey is missing.");
        }

        var fallback = BuildLocalFallbackResponse(request);
        NormalizeAndEnrichResponse(fallback, request);
        return fallback;
    }

    private static string BuildSystemPrompt(AiDesignRequest req)
    {
        var isAr = !string.Equals(req.Language, "en", StringComparison.OrdinalIgnoreCase);
        var langName = isAr ? "Arabic" : "English";
        return $$"""
        You are BLOCKO Senior AI Architect & Civil Structural Engineer.
        Decompose the user's building description (Arabic or English) into a TRUE multi-volume parametric 3D BIM Scene Graph in real meters centered around (0, 0), following the target building code ({{req.CountryCode}}, defaulting to JO_CODE Jordanian Building Code).

        Return ONLY a single valid JSON object (no markdown fences, no commentary, no thinking tags) matching this exact schema:
        {
          "buildingCodeName": "JO_CODE",
          "engineeringSummary": "concise architectural & structural summary in {{langName}}",
          "site": {
            "landWidthMeters": 0,
            "landDepthMeters": 0,
            "sunAzimuthDegrees": 135,
            "windDirection": "NW",
            "hasGarden": false,
            "hasPool": false,
            "hasTrees": false,
            "hasFence": false
          },
          "building": {
            "title": "short evocative architectural title in {{langName}}",
            "style": "modern|classic|l_shape|apartment",
            "shape": "rect|l_shape|u_shape|cantilever|stepped|hexagon|courtyard|custom",
            "facadeMaterial": "stone|exposed_concrete|glass_curtain|travertine|white_maan|wood",
            "widthMeters": 18,
            "depthMeters": 16,
            "floors": 2,
            "floorHeightMeters": 3.2,
            "slabSystem": "Ribbed|Solid|Flat",
            "slabThicknessMeters": 0.25,
            "masses": [
              {
                "id": "ground_core",
                "geometry": "box|hexagon|octagon|cylinder",
                "posX": 0,
                "posZ": -2,
                "startFloor": 0,
                "floorCount": 1,
                "widthMeters": 14,
                "depthMeters": 10,
                "rotationDeg": 0,
                "material": "stone|exposed_concrete|glass|wood|mashrabiya",
                "hasArches": false,
                "hasMashrabiya": false,
                "hasBalcony": false
              }
            ]
          },
          "sceneComponents": [
            {
              "type": "garden|pool|fountain|tree|fence|pergola|gate|door|courtyard|driveway",
              "subType": "grass|red_sand|stone_paving|rectangular|circular|infinity|olive|palm|cypress|stone_courses|iron_slats|modern_concrete|sliding_steel|double_iron|wood_steel|wood_pivot|double_arched|glass_entry|modern_steel",
              "posX": 0,
              "posY": 0,
              "posZ": 8,
              "width": 14,
              "depth": 6,
              "height": 1.8,
              "courses": 6,
              "colorHex": "#15803d",
              "secondaryColorHex": "#1e293b",
              "positionSide": "front",
              "offsetMeters": 0,
              "hasLighting": false,
              "materialDetails": "exact requested material/color detail",
              "label": "short label"
            }
          ],
          "boqItems": []
        }

        CRITICAL ARCHITECTURAL RULES:
        1. ALWAYS generate 2 to 6 distinct, realistic `building.masses` (in real meters) that genuinely sculpt the requested design:
           - Cantilever: ground core mass (`startFloor: 0`) + wider/offset upper mass (`startFloor: 1`, `hasBalcony: true`) overhanging by 2.5m–4.5m.
           - U-Shape / Courtyard: 3 connected masses forming a U around an open central courtyard. Set `hasArches` / `hasMashrabiya` if requested.
           - L-Shape: 2 perpendicular masses meeting at a corner.
           - Stepped / Terraced: 3+ stacked masses with progressive setback in `posZ` and shrinking depth per floor.
           - Hexagonal / Octagonal: primary `geometry: "hexagon"` or `"octagon"` mass plus glazed upper lantern or flanking terrace mass.
        2. STRICT ON-DEMAND RULE (ZERO UNREQUESTED ELEMENTS):
           - NEVER add `fence`, `gate`, `door`, `pool`, `garden`, `pergola`, `fountain`, `courtyard`, or `driveway` unless requested or implied by the user prompt!
           - If the user says "بدون سور" / "no fence" or does NOT mention a fence/wall, set `site.hasFence = false` and DO NOT emit a `fence` or `gate` component.
        3. For `fence` (ONLY when requested): set `width` & `depth` matching the requested land/plot size, `height` in meters, `courses` for stone base courses, `colorHex` for main wall color, `secondaryColorHex` for slats/trim, and exact `subType`:
           - `"iron_slats"` if the user asks for black/metal iron slats (شرائح حديد / سور حديد / مودرن بحديد).
           - `"modern_concrete"` if exposed concrete fence.
           - `"stone_courses"` if full stone fence.
        4. For `gate` (ONLY when requested): emit `type: "gate"`, `subType` (`"sliding_steel"`, `"double_iron"`, `"wood_steel"`), exact `width` (e.g. 3.5–5m), `height`, `colorHex`, `positionSide` (`"front"`), `offsetMeters`.
        5. For `door` (ONLY when custom main door is requested): emit `type: "door"`, `subType` (`"wood_pivot"`, `"double_arched"`, `"glass_entry"`, `"modern_steel"`), exact `width` (e.g. 1.6–2.6m), `height` (e.g. 2.4–3.2m), `colorHex` (e.g. walnut `#5c3a21`, black `#1e293b`, white `#f8fafc`), `hasLighting`, `materialDetails`.
        6. NEVER overlap `sceneComponents` (pool, fountain, pergola, trees) inside the building `masses` footprint!
        7. For `pool`, set `subType` to `infinity`, `circular`, or `rectangular` matching the prompt. For `tree`, emit 3–6 entries with `olive`, `palm`, or `cypress`.
        8. Match the exact requested `floors` count (1..6) and total ground-floor footprint area (sum of `startFloor == 0` masses). Leave `boqItems` empty (`[]`).
        """;
    }

    private async Task<AiBimResponse> CallGeminiAsync(string apiKey, string systemPrompt, string userPrompt, CancellationToken ct)
    {
        var client = _httpClientFactory.CreateClient();
        foreach (var model in GeminiModels)
        {
            using var modelCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            modelCts.CancelAfter(TimeSpan.FromSeconds(20));
            try
            {
                var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}";
                var payload = new
                {
                    contents = new[]
                    {
                        new { parts = new[] { new { text = $"{systemPrompt}\n\nUser Request: {userPrompt}" } } }
                    },
                    generationConfig = new
                    {
                        responseMimeType = "application/json",
                        temperature = 0.45
                    }
                };

                var resp = await client.PostAsync(url, new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"), modelCts.Token);
                var body = await resp.Content.ReadAsStringAsync(modelCts.Token);
                if (!resp.IsSuccessStatusCode)
                {
                    var snippet = body.Length > 200 ? body[..200] : body;
                    _logger.LogWarning("Gemini model {Model} returned {Status}: {Body}", model, (int)resp.StatusCode, snippet);
                    continue;
                }

                using var doc = JsonDocument.Parse(body);
                var text = doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
                var parsed = ParseAiJson(text, $"Google Gemini ({model})");
                if (parsed.Success) return parsed;
                _logger.LogWarning("Gemini model {Model} returned unparseable JSON.", model);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Gemini model {Model} failed.", model);
            }
        }

        return new AiBimResponse { Success = false };
    }

    private async Task<AiBimResponse> CallOpenRouterAsync(string apiKey, string systemPrompt, string userPrompt, CancellationToken ct)
    {
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        client.DefaultRequestHeaders.TryAddWithoutValidation("HTTP-Referer", "https://block-o.com");
        client.DefaultRequestHeaders.TryAddWithoutValidation("X-Title", "BLOCKO 3D BIM");

        foreach (var model in OpenRouterModels)
        {
            using var modelCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            modelCts.CancelAfter(TimeSpan.FromSeconds(22));
            try
            {
                var payload = new
                {
                    model,
                    temperature = 0.45,
                    messages = new[]
                    {
                        new { role = "system", content = systemPrompt },
                        new { role = "user", content = userPrompt }
                    }
                };

                var resp = await client.PostAsync("https://openrouter.ai/api/v1/chat/completions", new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"), modelCts.Token);
                var body = await resp.Content.ReadAsStringAsync(modelCts.Token);
                if (!resp.IsSuccessStatusCode)
                {
                    var snippet = body.Length > 200 ? body[..200] : body;
                    _logger.LogWarning("OpenRouter model {Model} returned {Status}: {Body}", model, (int)resp.StatusCode, snippet);
                    continue;
                }

                using var doc = JsonDocument.Parse(body);
                var text = doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString();
                var shortName = model.Contains('/') ? model.Split('/')[1].Replace(":free", "") : model;
                var parsed = ParseAiJson(text, $"NVIDIA Nemotron ({shortName})");
                if (parsed.Success) return parsed;
                _logger.LogWarning("OpenRouter model {Model} returned unparseable JSON.", model);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "OpenRouter model {Model} failed.", model);
            }
        }

        return new AiBimResponse { Success = false };
    }

    private static AiBimResponse ParseAiJson(string? rawText, string provider)
    {
        if (string.IsNullOrWhiteSpace(rawText)) return new AiBimResponse { Success = false };
        try
        {
            // Strip <think>...</think> reasoning blocks if present
            var clean = Regex.Replace(rawText, @"<think>[\s\S]*?</think>", "", RegexOptions.IgnoreCase).Trim();
            // Strip markdown code fences if present
            clean = Regex.Replace(clean, @"^```(?:json)?\s*", "", RegexOptions.IgnoreCase);
            clean = Regex.Replace(clean, @"\s*```$", "").Trim();

            var firstBrace = clean.IndexOf('{');
            var lastBrace = clean.LastIndexOf('}');
            if (firstBrace < 0 || lastBrace <= firstBrace)
            {
                return new AiBimResponse { Success = false };
            }

            clean = clean.Substring(firstBrace, lastBrace - firstBrace + 1);
            var parsed = JsonSerializer.Deserialize<AiBimResponse>(clean, JsonOpts);
            if (parsed == null) return new AiBimResponse { Success = false };

            parsed.Success = true;
            parsed.ProviderUsed = provider;
            return parsed;
        }
        catch
        {
            return new AiBimResponse { Success = false };
        }
    }

    private static void NormalizeAndEnrichResponse(AiBimResponse res, AiDesignRequest req)
    {
        res.Building ??= new BimBuildingSpec();
        res.Site ??= new BimSiteSpec();
        res.SceneComponents ??= new List<AiSceneComponentDto>();
        res.BoqItems ??= new List<AiBoqItem>();

        var b = res.Building;
        b.Floors = Math.Clamp(b.Floors <= 0 ? 2 : b.Floors, 1, 6);
        b.FloorHeightMeters = Math.Clamp(b.FloorHeightMeters <= 0 ? 3.2 : b.FloorHeightMeters, 2.8, 4.5);
        b.WidthMeters = Math.Clamp(b.WidthMeters <= 0 ? 16 : b.WidthMeters, 6, 45);
        b.DepthMeters = Math.Clamp(b.DepthMeters <= 0 ? 14 : b.DepthMeters, 6, 45);
        b.SlabThicknessMeters = Math.Clamp(b.SlabThicknessMeters <= 0 ? 0.25 : b.SlabThicknessMeters, 0.18, 0.40);
        b.SlabSystem = string.IsNullOrWhiteSpace(b.SlabSystem) ? "Ribbed" : b.SlabSystem;
        b.Shape = string.IsNullOrWhiteSpace(b.Shape) ? "custom" : b.Shape.Trim().ToLowerInvariant();
        b.Style = string.IsNullOrWhiteSpace(b.Style) ? "modern" : b.Style.Trim().ToLowerInvariant();
        b.FacadeMaterial = string.IsNullOrWhiteSpace(b.FacadeMaterial) ? "stone" : b.FacadeMaterial.Trim().ToLowerInvariant();
        res.BuildingCodeName = string.IsNullOrWhiteSpace(res.BuildingCodeName) ? "JO_CODE" : res.BuildingCodeName;

        // Keep and clamp dynamic AI masses; only synthesize if omitted/empty
        if (b.Masses == null || b.Masses.Count == 0)
        {
            b.Masses = SynthesizeMassesFromShape(b);
        }
        else
        {
            foreach (var m in b.Masses)
            {
                m.Geometry = string.IsNullOrWhiteSpace(m.Geometry) ? "box" : m.Geometry.Trim().ToLowerInvariant();
                m.Material = string.IsNullOrWhiteSpace(m.Material) ? b.FacadeMaterial : m.Material.Trim().ToLowerInvariant();
                m.WidthMeters = Math.Clamp(m.WidthMeters <= 0 ? 8 : m.WidthMeters, 2.5, 40);
                m.DepthMeters = Math.Clamp(m.DepthMeters <= 0 ? 8 : m.DepthMeters, 2.5, 40);
                m.StartFloor = Math.Clamp(m.StartFloor, 0, Math.Max(0, b.Floors - 1));
                m.FloorCount = Math.Clamp(m.FloorCount <= 0 ? 1 : m.FloorCount, 1, Math.Max(1, b.Floors - m.StartFloor));
                m.PosX = Math.Clamp(m.PosX, -22, 22);
                m.PosZ = Math.Clamp(m.PosZ, -22, 22);
            }
        }

        // Sync top-level floors and footprint envelope from actual masses
        var maxFloor = b.Masses.Max(m => m.StartFloor + m.FloorCount);
        b.Floors = Math.Clamp(Math.Max(b.Floors, maxFloor), 1, 6);

        var minX = b.Masses.Min(m => m.PosX - m.WidthMeters / 2.0);
        var maxX = b.Masses.Max(m => m.PosX + m.WidthMeters / 2.0);
        var minZ = b.Masses.Min(m => m.PosZ - m.DepthMeters / 2.0);
        var maxZ = b.Masses.Max(m => m.PosZ + m.DepthMeters / 2.0);
        b.WidthMeters = Math.Round(Math.Clamp(maxX - minX, 6, 45), 1);
        b.DepthMeters = Math.Round(Math.Clamp(maxZ - minZ, 6, 45), 1);

        // Post-Generation Validator: enforce on-demand fence/gate rules and honest plot dimensions
        var promptLower = (req.Prompt ?? string.Empty).ToLowerInvariant();
        var explicitlyNoFence = promptLower.Contains("بدون سور") || promptLower.Contains("بلا سور") ||
                                promptLower.Contains("no fence") || promptLower.Contains("without fence");
        if (explicitlyNoFence)
        {
            res.SceneComponents.RemoveAll(c =>
                string.Equals(c.Type, "fence", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(c.Type, "gate", StringComparison.OrdinalIgnoreCase));
            res.Site.HasFence = false;
        }

        var fenceComp = res.SceneComponents.FirstOrDefault(c => string.Equals(c.Type, "fence", StringComparison.OrdinalIgnoreCase));
        if (fenceComp != null && (promptLower.Contains("شرائح") || promptLower.Contains("حديد") || promptLower.Contains("iron") || promptLower.Contains("slat")))
        {
            if (string.IsNullOrWhiteSpace(fenceComp.SubType) || fenceComp.SubType.Equals("stone_courses", StringComparison.OrdinalIgnoreCase))
            {
                fenceComp.SubType = "iron_slats";
            }
        }

        // Respect requested plot size without forcing inflated +10/+14 hardcoded margins
        var minPlotW = b.WidthMeters + 3.0;
        var minPlotD = b.DepthMeters + 3.5;
        res.Site.LandWidthMeters = Math.Round(res.Site.LandWidthMeters > 0 ? Math.Max(res.Site.LandWidthMeters, minPlotW) : (b.WidthMeters + 5.0), 1);
        res.Site.LandDepthMeters = Math.Round(res.Site.LandDepthMeters > 0 ? Math.Max(res.Site.LandDepthMeters, minPlotD) : (b.DepthMeters + 6.0), 1);
        res.Site.HasGarden = res.SceneComponents.Any(c => string.Equals(c.Type, "garden", StringComparison.OrdinalIgnoreCase));
        res.Site.HasPool = res.SceneComponents.Any(c => string.Equals(c.Type, "pool", StringComparison.OrdinalIgnoreCase));
        res.Site.HasTrees = res.SceneComponents.Any(c => string.Equals(c.Type, "tree", StringComparison.OrdinalIgnoreCase));
        res.Site.HasFence = res.SceneComponents.Any(c => string.Equals(c.Type, "fence", StringComparison.OrdinalIgnoreCase));

        EnrichEngineeringBoq(res, req);
    }

    private static List<BimMassDto> SynthesizeMassesFromShape(BimBuildingSpec b)
    {
        var w = b.WidthMeters;
        var d = b.DepthMeters;
        var mat = b.FacadeMaterial;

        return b.Shape switch
        {
            "u_shape" or "courtyard" => new List<BimMassDto>
            {
                new() { Id = "rear_spine", Geometry = "box", PosX = 0, PosZ = -d * 0.32, StartFloor = 0, FloorCount = b.Floors, WidthMeters = w, DepthMeters = d * 0.36, Material = mat, HasArches = true },
                new() { Id = "left_wing", Geometry = "box", PosX = -w * 0.36, PosZ = d * 0.14, StartFloor = 0, FloorCount = b.Floors, WidthMeters = w * 0.28, DepthMeters = d * 0.62, Material = mat, HasMashrabiya = true },
                new() { Id = "right_wing", Geometry = "box", PosX = w * 0.36, PosZ = d * 0.14, StartFloor = 0, FloorCount = b.Floors, WidthMeters = w * 0.28, DepthMeters = d * 0.62, Material = mat, HasMashrabiya = true }
            },
            "l_shape" => new List<BimMassDto>
            {
                new() { Id = "main_wing", Geometry = "box", PosX = -w * 0.12, PosZ = -d * 0.22, StartFloor = 0, FloorCount = b.Floors, WidthMeters = w * 0.78, DepthMeters = d * 0.48, Material = mat },
                new() { Id = "side_wing", Geometry = "box", PosX = -w * 0.30, PosZ = d * 0.20, StartFloor = 0, FloorCount = b.Floors, WidthMeters = w * 0.42, DepthMeters = d * 0.48, Material = mat, HasBalcony = b.Floors > 1 }
            },
            "cantilever" => new List<BimMassDto>
            {
                new() { Id = "ground_core", Geometry = "box", PosX = -1.2, PosZ = -1.0, StartFloor = 0, FloorCount = 1, WidthMeters = w * 0.72, DepthMeters = d * 0.72, Material = mat },
                new() { Id = "upper_cantilever", Geometry = "box", PosX = 1.6, PosZ = 1.2, StartFloor = 1, FloorCount = Math.Max(1, b.Floors - 1), WidthMeters = w * 0.96, DepthMeters = d * 0.84, Material = mat == "stone" ? "exposed_concrete" : mat, HasBalcony = true },
                new() { Id = "glass_gallery", Geometry = "box", PosX = w * 0.25, PosZ = 1.6, StartFloor = 1, FloorCount = 1, WidthMeters = w * 0.42, DepthMeters = d * 0.40, Material = "glass", HasBalcony = true }
            },
            "stepped" => Enumerable.Range(0, b.Floors).Select(f => new BimMassDto
            {
                Id = $"terrace_f{f}",
                Geometry = "box",
                PosX = 0,
                PosZ = -f * (d * 0.16),
                StartFloor = f,
                FloorCount = 1,
                WidthMeters = Math.Max(6, w * (1.0 - f * 0.10)),
                DepthMeters = Math.Max(5.5, d * (1.0 - f * 0.18)),
                Material = f == b.Floors - 1 ? "glass" : mat,
                HasBalcony = f > 0
            }).ToList(),
            "hexagon" => new List<BimMassDto>
            {
                new() { Id = "hex_main", Geometry = "hexagon", PosX = 0, PosZ = 0, StartFloor = 0, FloorCount = 1, WidthMeters = w, DepthMeters = w, Material = mat },
                new() { Id = "hex_lantern", Geometry = "hexagon", PosX = 0, PosZ = 0, StartFloor = 1, FloorCount = Math.Max(1, b.Floors - 1), WidthMeters = w * 0.74, DepthMeters = w * 0.74, Material = "glass", HasBalcony = true }
            },
            _ => new List<BimMassDto>
            {
                new() { Id = "main_body", Geometry = "box", PosX = 0, PosZ = 0, StartFloor = 0, FloorCount = b.Floors, WidthMeters = w, DepthMeters = d, Material = mat, HasBalcony = b.Floors > 1 }
            }
        };
    }

    private static void EnrichEngineeringBoq(AiBimResponse res, AiDesignRequest req)
    {
        var isAr = !string.Equals(req.Language, "en", StringComparison.OrdinalIgnoreCase);
        var b = res.Building;
        var isFlatOrCantilever = b.SlabSystem.Contains("Flat", StringComparison.OrdinalIgnoreCase)
            || b.Shape.Contains("cantilever", StringComparison.OrdinalIgnoreCase)
            || b.Masses.Any(m => m.StartFloor > 0);

        double totalBuiltUpArea = 0;
        double facadeArea = 0;

        foreach (var m in b.Masses)
        {
            double floorArea;
            double perim;
            if (m.Geometry is "hexagon" or "octagon" or "cylinder")
            {
                var r = Math.Max(m.WidthMeters, m.DepthMeters) / 2.0;
                floorArea = m.Geometry == "hexagon" ? 2.598 * r * r : (m.Geometry == "octagon" ? 2.828 * r * r : Math.PI * r * r);
                perim = m.Geometry == "hexagon" ? 6 * r : (m.Geometry == "octagon" ? 6.12 * r : 2 * Math.PI * r);
            }
            else
            {
                floorArea = m.WidthMeters * m.DepthMeters;
                perim = 2 * (m.WidthMeters + m.DepthMeters);
            }

            totalBuiltUpArea += floorArea * m.FloorCount;
            facadeArea += perim * (m.FloorCount * b.FloorHeightMeters) * 0.80; // Net of main openings
        }

        totalBuiltUpArea = Math.Max(60, Math.Round(totalBuiltUpArea, 1));
        var concreteRate = isFlatOrCantilever ? 0.43 : 0.38;
        var rebarKgRate = isFlatOrCantilever ? 49.0 : 42.0;

        var concreteM3 = Math.Round(totalBuiltUpArea * concreteRate, 1);
        var steelTons = Math.Round(totalBuiltUpArea * rebarKgRate / 1000.0, 2);
        var netFacade = Math.Round(facadeArea, 1);

        var items = new List<AiBoqItem>
        {
            new()
            {
                Material = isAr ? "خرسانة جاهزة B300 (هيكل وقواعد وعقدات)" : "Ready-Mix Concrete B300 (Structure & Slabs)",
                Quantity = concreteM3.ToString("N1", CultureInfo.InvariantCulture),
                Unit = isAr ? "م³" : "m³",
                CodeRationale = isAr
                    ? $"مساحة مسطحة {totalBuiltUpArea:N0} م² × {concreteRate:0.00} م³/م² ({res.BuildingCodeName})"
                    : $"{totalBuiltUpArea:N0} m² built-up × {concreteRate:0.00} m³/m² ({res.BuildingCodeName})"
            },
            new()
            {
                Material = isAr ? "حديد تسليح شد عالي Grade 60" : "Reinforcing Steel Rebar Grade 60",
                Quantity = steelTons.ToString("N2", CultureInfo.InvariantCulture),
                Unit = isAr ? "طن" : "Ton",
                CodeRationale = isAr
                    ? $"معدل تسليح إنشائي {rebarKgRate:0} كغم/م² ({(isFlatOrCantilever ? "فلات سلاب / كابولي" : "عقدة عصب هوردي")})"
                    : $"{rebarKgRate:0} kg/m² ({(isFlatOrCantilever ? "Flat slab / cantilever" : "Ribbed slab")})"
            },
            new()
            {
                Material = isAr ? $"تكسية الواجهات ({b.FacadeMaterial})" : $"Facade Cladding ({b.FacadeMaterial})",
                Quantity = netFacade.ToString("N1", CultureInfo.InvariantCulture),
                Unit = isAr ? "م²" : "m²",
                CodeRationale = isAr
                    ? "صافي محيط الكتل المعمارية × الارتفاع بعد خصم الفتحات (20%)"
                    : "Net mass perimeter × height less 20% glazing allowance"
            }
        };

        // Pool RC Shell & Waterproofing
        var pool = res.SceneComponents.FirstOrDefault(c => string.Equals(c.Type, "pool", StringComparison.OrdinalIgnoreCase));
        if (pool != null)
        {
            var pw = Math.Max(3.0, pool.Width);
            var pd = Math.Max(3.0, pool.Depth);
            var depth = 1.65;
            var isCirc = pool.SubType.Contains("circ", StringComparison.OrdinalIgnoreCase);
            var poolFloorArea = isCirc ? Math.PI * Math.Pow(Math.Max(pw, pd) / 2.0, 2) : pw * pd;
            var poolWallArea = isCirc ? Math.PI * Math.Max(pw, pd) * depth : 2 * (pw + pd) * depth;
            var waterproofArea = Math.Round(poolFloorArea + poolWallArea, 1);
            var poolConcrete = Math.Round(waterproofArea * 0.25, 1);

            items.Add(new AiBoqItem
            {
                Material = isAr ? "مسبح: خرسانة مسلحة + عزل مائي (بيتومين/بلوري)" : "Pool: RC Shell & Waterproofing Membrane",
                Quantity = waterproofArea.ToString("N1", CultureInfo.InvariantCulture),
                Unit = isAr ? "م² عزل" : "m² membrane",
                CodeRationale = isAr
                    ? $"أرضية وجدران عمق {depth:0.00} م • خرسانة مسبح ≈ {poolConcrete:N1} م³"
                    : $"Basin floor & {depth:0.00}m walls • Pool RC ≈ {poolConcrete:N1} m³"
            });
        }

        // Fence Stone Courses / Iron Slats / Concrete & RC Columns
        var fence = res.SceneComponents.FirstOrDefault(c => string.Equals(c.Type, "fence", StringComparison.OrdinalIgnoreCase));
        if (fence != null)
        {
            var fw = fence.Width >= 6 ? fence.Width : res.Site.LandWidthMeters;
            var fd = fence.Depth >= 6 ? fence.Depth : res.Site.LandDepthMeters;
            var perim = Math.Round(2 * (fw + fd), 1);
            var courses = Math.Clamp(fence.Courses <= 0 ? 6 : fence.Courses, 2, 14);
            var hMeters = fence.Height > 0.6 ? fence.Height : courses * 0.28;
            var cols = (int)Math.Ceiling(perim / 4.0);
            var fenceArea = Math.Round(perim * hMeters, 1);
            var isIronSlats = (fence.SubType ?? "").Contains("iron", StringComparison.OrdinalIgnoreCase) || (fence.SubType ?? "").Contains("slat", StringComparison.OrdinalIgnoreCase);
            var isConcrete = (fence.SubType ?? "").Contains("concrete", StringComparison.OrdinalIgnoreCase);
            var fenceTitle = isIronSlats
                ? (isAr ? $"سور مودرن (قاعدة حجر + شرائح حديد + {cols} عمود)" : $"Modern Fence (Stone Base + Iron Slats + {cols} cols)")
                : isConcrete
                    ? (isAr ? $"سور خرسانة مكشوفة ({cols} عمود)" : $"Exposed Concrete Fence ({cols} cols)")
                    : (isAr ? $"سور خارجي ({courses} مداميك حجر + {cols} عمود)" : $"Perimeter Fence ({courses} courses + {cols} RC cols)");

            items.Add(new AiBoqItem
            {
                Material = fenceTitle,
                Quantity = fenceArea.ToString("N1", CultureInfo.InvariantCulture),
                Unit = isAr ? "م²" : "m²",
                CodeRationale = isAr
                    ? $"محيط {perim:N0} م × ارتفاع {hMeters:0.00} م ({(string.IsNullOrWhiteSpace(fence.MaterialDetails) ? "مع قواعد شريطية" : fence.MaterialDetails)})"
                    : $"{perim:N0}m perimeter × {hMeters:0.00}m height"
            });
        }

        // Custom On-Demand Gate & Main Entrance Door
        var gate = res.SceneComponents.FirstOrDefault(c => string.Equals(c.Type, "gate", StringComparison.OrdinalIgnoreCase));
        if (gate != null)
        {
            var gw = gate.Width > 1.5 ? gate.Width : 4.0;
            var gh = gate.Height > 1.0 ? gate.Height : 2.2;
            items.Add(new AiBoqItem
            {
                Material = isAr ? $"بوابة خارجية ({gate.SubType})" : $"Perimeter Gate ({gate.SubType})",
                Quantity = $"{gw:0.#}×{gh:0.#}",
                Unit = isAr ? "م" : "m",
                CodeRationale = string.IsNullOrWhiteSpace(gate.MaterialDetails)
                    ? (isAr ? $"لون {gate.ColorHex} مع محرك/مفصلات ثقيلة" : $"Color {gate.ColorHex}, heavy-duty hardware")
                    : gate.MaterialDetails
            });
        }

        var door = res.SceneComponents.FirstOrDefault(c => string.Equals(c.Type, "door", StringComparison.OrdinalIgnoreCase));
        if (door != null)
        {
            var dw = door.Width > 0.8 ? door.Width : 1.8;
            var dh = door.Height > 1.8 ? door.Height : 2.5;
            items.Add(new AiBoqItem
            {
                Material = isAr ? $"باب مدخل رئيسي مخصص ({door.SubType})" : $"Custom Main Entrance Door ({door.SubType})",
                Quantity = $"{dw:0.#}×{dh:0.#}",
                Unit = isAr ? "م" : "m",
                CodeRationale = string.IsNullOrWhiteSpace(door.MaterialDetails)
                    ? (isAr ? $"لون {door.ColorHex} {(door.HasLighting ? "مع إضاءة جانبية LED" : "")}" : $"Color {door.ColorHex}")
                    : door.MaterialDetails
            });
        }

        // Landscaping / Red Sand / Stone Paving
        var gardens = res.SceneComponents.Where(c => string.Equals(c.Type, "garden", StringComparison.OrdinalIgnoreCase)).ToList();
        if (gardens.Count > 0)
        {
            var totalGarden = Math.Round(gardens.Sum(g => Math.Max(2, g.Width) * Math.Max(2, g.Depth)), 1);
            var hasSand = gardens.Any(g => g.SubType.Contains("sand", StringComparison.OrdinalIgnoreCase));
            var hasPaving = gardens.Any(g => g.SubType.Contains("paving", StringComparison.OrdinalIgnoreCase) || g.SubType.Contains("stone", StringComparison.OrdinalIgnoreCase));
            var label = hasSand && hasPaving ? (isAr ? "تنسيق موقع (رمل أحمر وبلاط حجر)" : "Sitework (Red Sand & Stone Paving)")
                      : hasSand ? (isAr ? "فرش رمل أحمر وتجهيز حديقة" : "Red Sand & Garden Sub-base")
                      : hasPaving ? (isAr ? "تبليط حجر خارجي للموقع" : "External Stone Paving")
                      : (isAr ? "أعمال تنسيق وحديقة خارجية" : "Garden Landscaping Area");

            items.Add(new AiBoqItem
            {
                Material = label,
                Quantity = totalGarden.ToString("N1", CultureInfo.InvariantCulture),
                Unit = isAr ? "م²" : "m²",
                CodeRationale = isAr ? "مساحة مناطق الحدائق والممرات الخارجية" : "Total external garden & paving footprint"
            });
        }

        res.BoqItems = items;
    }

    private static AiBimResponse BuildLocalFallbackResponse(AiDesignRequest req)
    {
        var p = req.Prompt ?? "";
        var areaMatch = Regex.Match(p, @"(\d{2,4})\s*(?:m2|m²|متر|م2)", RegexOptions.IgnoreCase);
        var area = areaMatch.Success && int.TryParse(areaMatch.Groups[1].Value, out var a) ? Math.Clamp(a, 80, 1800) : 360;
        var floors = p.Contains("طابق واحد") || p.Contains("1 floor", StringComparison.OrdinalIgnoreCase) ? 1
                   : p.Contains("طابقين") || p.Contains("2 floor", StringComparison.OrdinalIgnoreCase) ? 2
                   : Regex.Match(p, @"(\d+)\s*(?:طوابق|طابق|floors?|stor(?:y|ies))", RegexOptions.IgnoreCase) is { Success: true } fm && int.TryParse(fm.Groups[1].Value, out var f) ? Math.Clamp(f, 1, 6)
                   : 2;

        var shape = p.Contains("حرف U", StringComparison.OrdinalIgnoreCase) || p.Contains("u-shape", StringComparison.OrdinalIgnoreCase) || p.Contains("فناء") ? "u_shape"
                  : p.Contains("سداسي", StringComparison.OrdinalIgnoreCase) || p.Contains("hex", StringComparison.OrdinalIgnoreCase) ? "hexagon"
                  : p.Contains("مدرج", StringComparison.OrdinalIgnoreCase) || p.Contains("stepped", StringComparison.OrdinalIgnoreCase) || p.Contains("terrace", StringComparison.OrdinalIgnoreCase) ? "stepped"
                  : p.Contains("معلق", StringComparison.OrdinalIgnoreCase) || p.Contains("cantilever", StringComparison.OrdinalIgnoreCase) || p.Contains("كابولي") ? "cantilever"
                  : p.Contains("حرف L", StringComparison.OrdinalIgnoreCase) || p.Contains("l-shape", StringComparison.OrdinalIgnoreCase) ? "l_shape"
                  : "rect";

        var style = shape is "u_shape" or "l_shape" ? "l_shape"
                  : p.Contains("كلاسيك") || p.Contains("أقواس") || p.Contains("classic", StringComparison.OrdinalIgnoreCase) ? "classic"
                  : p.Contains("عمارة") || p.Contains("apartment", StringComparison.OrdinalIgnoreCase) ? "apartment"
                  : "modern";

        var facade = p.Contains("خرسانة مكشوفة") || p.Contains("concrete", StringComparison.OrdinalIgnoreCase) ? "exposed_concrete"
                   : p.Contains("زجاج") || p.Contains("glass", StringComparison.OrdinalIgnoreCase) ? "glass_curtain"
                   : "stone";

        var slab = p.Contains("flat", StringComparison.OrdinalIgnoreCase) || p.Contains("فلات") || shape == "cantilever" ? "Flat" : "Ribbed";
        var side = Math.Round(Math.Sqrt(area), 1);

        var coursesMatch = Regex.Match(p, @"(\d+)\s*(?:مداميك|مدماك|courses?)", RegexOptions.IgnoreCase);
        var courses = coursesMatch.Success && int.TryParse(coursesMatch.Groups[1].Value, out var cVal) ? Math.Clamp(cVal, 3, 12) : 6;

        var hasGarden = p.Contains("حديقة") || p.Contains("رمل") || p.Contains("بلاط") || p.Contains("garden", StringComparison.OrdinalIgnoreCase);
        var hasPool = p.Contains("مسبح") || p.Contains("pool", StringComparison.OrdinalIgnoreCase);
        var hasFountain = p.Contains("نافورة") || p.Contains("fountain", StringComparison.OrdinalIgnoreCase);
        var hasPergola = p.Contains("برجولة") || p.Contains("pergola", StringComparison.OrdinalIgnoreCase);
        var hasTrees = p.Contains("شجر") || p.Contains("أشجار") || p.Contains("زيتون") || p.Contains("نخيل") || p.Contains("سرو") || p.Contains("tree", StringComparison.OrdinalIgnoreCase);
        var hasFence = p.Contains("سور") || p.Contains("fence", StringComparison.OrdinalIgnoreCase) || true;

        var landW = Math.Round(side + 12, 1);
        var landD = Math.Round(side + 16, 1);
        var gardenSub = p.Contains("رمل أحمر") || p.Contains("red sand", StringComparison.OrdinalIgnoreCase) ? "red_sand"
                      : p.Contains("مبلط") || p.Contains("بلاط") || p.Contains("paving", StringComparison.OrdinalIgnoreCase) ? "stone_paving"
                      : "grass";
        var poolSub = p.Contains("دائري") || p.Contains("circular", StringComparison.OrdinalIgnoreCase) ? "circular"
                    : p.Contains("لا متناهي") || p.Contains("infinity", StringComparison.OrdinalIgnoreCase) ? "infinity"
                    : "rectangular";
        var treeSub = p.Contains("نخيل") || p.Contains("palm", StringComparison.OrdinalIgnoreCase) ? "palm"
                    : p.Contains("سرو") || p.Contains("cypress", StringComparison.OrdinalIgnoreCase) ? "cypress"
                    : "olive";

        var components = new List<AiSceneComponentDto>();
        if (hasGarden) components.Add(new AiSceneComponentDto { Type = "garden", SubType = gardenSub, PosX = 0, PosY = 0, PosZ = side * 0.55 + 3.5, Width = side + 6, Depth = 7, Height = 0.08, ColorHex = gardenSub == "red_sand" ? "#c2593f" : "#4ade80" });
        if (hasPool) components.Add(new AiSceneComponentDto { Type = "pool", SubType = poolSub, PosX = 4.5, PosY = 0, PosZ = side * 0.55 + 3.8, Width = poolSub == "circular" ? 6 : 8, Depth = poolSub == "circular" ? 6 : 4, Height = 1.6 });
        if (hasFountain) components.Add(new AiSceneComponentDto { Type = "fountain", SubType = "stone", PosX = 0, PosY = 0, PosZ = shape == "u_shape" ? 2.5 : side * 0.55 + 3.0, Width = 3.2, Depth = 3.2, Height = 1.4 });
        if (hasPergola) components.Add(new AiSceneComponentDto { Type = "pergola", SubType = "wood", PosX = -4.8, PosY = 0, PosZ = side * 0.55 + 3.6, Width = 5.0, Depth = 4.0, Height = 2.9 });
        if (hasTrees)
        {
            components.Add(new AiSceneComponentDto { Type = "tree", SubType = treeSub, PosX = -landW * 0.36, PosY = 0, PosZ = side * 0.55 + 4.5, Width = 2.4, Depth = 2.4, Height = 4.8 });
            components.Add(new AiSceneComponentDto { Type = "tree", SubType = p.Contains("نخيل") ? "palm" : treeSub, PosX = landW * 0.36, PosY = 0, PosZ = side * 0.55 + 4.5, Width = 2.4, Depth = 2.4, Height = 5.6 });
            components.Add(new AiSceneComponentDto { Type = "tree", SubType = p.Contains("سرو") ? "cypress" : "olive", PosX = -landW * 0.38, PosY = 0, PosZ = 0, Width = 2.0, Depth = 2.0, Height = 5.2 });
            components.Add(new AiSceneComponentDto { Type = "tree", SubType = p.Contains("سرو") ? "cypress" : "olive", PosX = landW * 0.38, PosY = 0, PosZ = -2, Width = 2.0, Depth = 2.0, Height = 4.6 });
        }
        if (hasFence) components.Add(new AiSceneComponentDto { Type = "fence", SubType = "stone_courses", PosX = 0, PosY = 0, PosZ = 0, Width = landW, Depth = landD, Height = courses * 0.28, Courses = courses });

        return new AiBimResponse
        {
            Success = true,
            ProviderUsed = "BLOCKO-Local-Parametric-BIM",
            BuildingCodeName = req.CountryCode ?? "JO_CODE",
            EngineeringSummary = $"Parametric {floors}-floor {shape} ({area} m², {facade}, {slab} slab) per {req.CountryCode ?? "JO_CODE"}.",
            Site = new BimSiteSpec
            {
                LandWidthMeters = landW,
                LandDepthMeters = landD,
                HasGarden = hasGarden,
                HasPool = hasPool,
                HasTrees = hasTrees,
                HasFence = hasFence
            },
            SceneComponents = components,
            Building = new BimBuildingSpec
            {
                Title = $"{shape.Replace("_", " ").ToUpperInvariant()} • {floors}F",
                Style = style,
                Shape = shape,
                FacadeMaterial = facade,
                WidthMeters = side,
                DepthMeters = side,
                Floors = floors,
                SlabSystem = slab,
                SlabThicknessMeters = 0.25
            }
        };
    }
}
