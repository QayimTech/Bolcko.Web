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
    public string ShareCode { get; set; } = string.Empty;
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
    public string Type { get; set; } = string.Empty; // garden, pool, fountain, tree, fence, pergola, gate, door, courtyard, driveway
    public string SubType { get; set; } = string.Empty; // grass, red_sand, stone_paving, rectangular, circular, infinity, olive, palm, cypress, stone_courses, iron_slats, modern_concrete, sliding_steel, double_iron, wood_pivot, double_arched, glass_entry
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double PosZ { get; set; }
    public double Width { get; set; }
    public double Depth { get; set; }
    public double Height { get; set; }
    public int Courses { get; set; } = 6;
    public string ColorHex { get; set; } = "#22c55e";
    public string SecondaryColorHex { get; set; } = string.Empty;
    public string PositionSide { get; set; } = "front"; // front, back, left, right
    public double OffsetMeters { get; set; } = 0;
    public bool HasLighting { get; set; } = false;
    public string MaterialDetails { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
}

public class BimSiteSpec
{
    public double LandWidthMeters { get; set; } = 28;
    public double LandDepthMeters { get; set; } = 32;
    public double SunAzimuthDegrees { get; set; } = 135;
    public string WindDirection { get; set; } = "NW";
    public bool HasGarden { get; set; }
    public bool HasPool { get; set; }
    public bool HasTrees { get; set; }
    public bool HasFence { get; set; }
}

public class BimMassDto
{
    public string Id { get; set; } = "main";
    public string Geometry { get; set; } = "box"; // box, hexagon, octagon, cylinder
    public double PosX { get; set; } = 0;
    public double PosZ { get; set; } = 0;
    public int StartFloor { get; set; } = 0;
    public int FloorCount { get; set; } = 1;
    public double WidthMeters { get; set; } = 12;
    public double DepthMeters { get; set; } = 10;
    public double RotationDeg { get; set; } = 0;
    public string Material { get; set; } = "stone"; // stone, exposed_concrete, glass, wood, mashrabiya
    public bool HasArches { get; set; } = false;
    public bool HasMashrabiya { get; set; } = false;
    public bool HasBalcony { get; set; } = false;
}

public class BimBuildingSpec
{
    public string Title { get; set; } = string.Empty;
    public string Style { get; set; } = "modern"; // classic, modern, l_shape, apartment
    public string Shape { get; set; } = "custom"; // rect, l_shape, u_shape, cantilever, stepped, hexagon, courtyard, custom
    public string FacadeMaterial { get; set; } = "stone"; // stone, exposed_concrete, glass_curtain, travertine, white_maan, wood
    public double WidthMeters { get; set; } = 16;
    public double DepthMeters { get; set; } = 18;
    public int Floors { get; set; } = 2;
    public double FloorHeightMeters { get; set; } = 3.2;
    public string SlabSystem { get; set; } = "Ribbed"; // Ribbed, Solid, Flat
    public double SlabThicknessMeters { get; set; } = 0.25;
    public List<BimMassDto> Masses { get; set; } = new();
}

public class AiBoqItem
{
    public string Material { get; set; } = string.Empty;
    public string Quantity { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public string CodeRationale { get; set; } = string.Empty;
}
