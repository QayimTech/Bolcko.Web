using System;
using System.Collections.Generic;

namespace Bolcko.Domain.Entities.Calculator;

public class ArchitecturalStyle
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public double DefaultWidthMeters { get; set; }
    public double DefaultDepthMeters { get; set; }
    public int DefaultFloors { get; set; }
    public string DefaultSlabSystem { get; set; } = "Ribbed";
    public string DefaultStoneQuarry { get; set; } = "ruwaished";
    public bool IsActive { get; set; } = true;
    public ICollection<AiBimDesign> Designs { get; set; } = new List<AiBimDesign>();
}

public class AiBimDesign
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public int StyleId { get; set; }
    public ArchitecturalStyle Style { get; set; } = null!;
    public string PromptText { get; set; } = string.Empty;
    public string BuildingCode { get; set; } = "JO_CODE";
    public double WidthMeters { get; set; }
    public double DepthMeters { get; set; }
    public int Floors { get; set; }
    public double FloorHeightMeters { get; set; } = 3.2;
    public string SlabSystem { get; set; } = "Ribbed";
    public double SlabThicknessMeters { get; set; } = 0.25;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<AiBimBoqItem> BoqItems { get; set; } = new List<AiBimBoqItem>();
}

public class AiBimBoqItem
{
    public int Id { get; set; }
    public int DesignId { get; set; }
    public AiBimDesign Design { get; set; } = null!;
    public string MaterialName { get; set; } = string.Empty;
    public string Quantity { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public string CodeRationale { get; set; } = string.Empty;
}
