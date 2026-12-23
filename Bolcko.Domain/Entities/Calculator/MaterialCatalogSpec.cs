using System.Collections.Generic;

namespace Bolcko.Domain.Entities.Calculator
{
    public class MaterialCatalogSpec
    {
        public int Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Category { get; set; } = "NaturalStone"; // NaturalStone, ArtificialStone, RoofTile, Glazing
        public string NameAr { get; set; } = string.Empty;
        public string NameEn { get; set; } = string.Empty;
        public string OriginAr { get; set; } = string.Empty;
        public string OriginEn { get; set; } = string.Empty;
        public string BaseColorHex { get; set; } = "#e8e3d5";
        public double Roughness { get; set; } = 0.78;
        public double Metalness { get; set; } = 0.04;
        public decimal UnitPriceJod { get; set; } = 22.00m;
        public string Unit { get; set; } = "m2";
        public double DefaultLengthCm { get; set; } = 50;
        public double DefaultWidthCm { get; set; } = 25;
        public double DefaultThicknessCm { get; set; } = 5;
        public double AbsorptionPercent { get; set; } = 2.5;
        public double CompressiveStrengthMpa { get; set; } = 65;
        public bool IsActive { get; set; } = true;
        public ICollection<MaterialFinish> Finishes { get; set; } = new List<MaterialFinish>();
    }
}
