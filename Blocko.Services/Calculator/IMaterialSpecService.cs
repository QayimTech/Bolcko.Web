using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace Blocko.Services.Calculator;

public interface IMaterialSpecService
{
    Task<List<MaterialCatalogDto>> GetAllActiveMaterialsAsync(CancellationToken ct = default);
}

public class MaterialCatalogDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string OriginAr { get; set; } = string.Empty;
    public string OriginEn { get; set; } = string.Empty;
    public string BaseColorHex { get; set; } = "#e8e3d5";
    public double Roughness { get; set; }
    public double Metalness { get; set; }
    public decimal UnitPriceJod { get; set; }
    public string Unit { get; set; } = "m2";
    public double DefaultLengthCm { get; set; }
    public double DefaultWidthCm { get; set; }
    public double DefaultThicknessCm { get; set; }
    public double AbsorptionPercent { get; set; }
    public double CompressiveStrengthMpa { get; set; }
    public List<MaterialFinishDto> Finishes { get; set; } = new();
}

public class MaterialFinishDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string PatternType { get; set; } = "chiseled";
    public double NormalStrength { get; set; }
    public double RoughnessDelta { get; set; }
    public decimal PriceDeltaJod { get; set; }
}
