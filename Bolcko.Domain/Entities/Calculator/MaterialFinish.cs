namespace Bolcko.Domain.Entities.Calculator
{
    public class MaterialFinish
    {
        public int Id { get; set; }
        public int MaterialCatalogSpecId { get; set; }
        public MaterialCatalogSpec? MaterialCatalogSpec { get; set; }
        public string Code { get; set; } = string.Empty;
        public string NameAr { get; set; } = string.Empty;
        public string NameEn { get; set; } = string.Empty;
        public string PatternType { get; set; } = "chiseled"; // chiseled, rockface, flamed, bushhammered, smooth, linear_groove, wave_tile, glass_curtain
        public double NormalStrength { get; set; } = 1.0;
        public double RoughnessDelta { get; set; } = 0.0;
        public decimal PriceDeltaJod { get; set; } = 0.0m;
    }
}
