using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace Blocko.Services.AI;

public interface IAiConstructionService
{
    Task<AiBimResponse> GenerateBimAndBoqAsync(AiDesignRequest request, CancellationToken ct = default);
}

public class AiDesignRequest
{
    public string Prompt { get; set; } = string.Empty;
    public string CountryCode { get; set; } = "JO";
    public string Language { get; set; } = "ar";
}

public class AiBimResponse
{
    public bool Success { get; set; }
    public string ProviderUsed { get; set; } = string.Empty;
    public string BuildingCodeName { get; set; } = string.Empty;
    public string EngineeringSummary { get; set; } = string.Empty;
    public string ErrorMessage { get; set; } = string.Empty;
    public BimSiteSpec Site { get; set; } = new();
    public BimBuildingSpec Building { get; set; } = new();
    public List<AiBoqItem> BoqItems { get; set; } = new();
    public List<AiSceneComponentDto> SceneComponents { get; set; } = new();
}

public class AiSceneComponentDto
{
    public string Type { get; set; } = string.Empty; // garden, pool, tree, fence
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double PosZ { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Height { get; set; }
    public string ColorHex { get; set; } = "#22c55e";
}

public class BimSiteSpec
{
    public double LandWidthMeters { get; set; } = 25;
    public double LandDepthMeters { get; set; } = 30;
    public double SunAzimuthDegrees { get; set; } = 135;
    public string WindDirection { get; set; } = "NW";
    public bool HasGarden { get; set; }
    public bool HasPool { get; set; }
    public bool HasTrees { get; set; }
    public bool HasFence { get; set; }
}

public class BimBuildingSpec
{
    public string Style { get; set; } = "modern"; // classic, modern, l_shape, apartment
    public double WidthMeters { get; set; } = 16;
    public double DepthMeters { get; set; } = 18;
    public int Floors { get; set; } = 2;
    public double FloorHeightMeters { get; set; } = 3.2;
    public string SlabSystem { get; set; } = "Ribbed"; // Ribbed, Solid, Flat
    public double SlabThicknessMeters { get; set; } = 0.25;
}

public class AiBoqItem
{
    public string Material { get; set; } = string.Empty;
    public string Quantity { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public string CodeRationale { get; set; } = string.Empty;
}
