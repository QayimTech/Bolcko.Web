using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Blocko.Persistence;
using Bolcko.Domain.Entities.Calculator;
using Microsoft.EntityFrameworkCore;

namespace Blocko.Services.Calculator;

public class MaterialSpecService : IMaterialSpecService
{
    private readonly BlockoDbContext _db;
    private static volatile bool _initialized;

    public MaterialSpecService(BlockoDbContext db)
    {
        _db = db;
    }

    private async Task EnsureSeededAsync(CancellationToken ct)
    {
        if (_initialized) return;

        const string sql = @"
            CREATE TABLE IF NOT EXISTS ""MaterialCatalogSpecs"" (
                ""Id"" serial PRIMARY KEY,
                ""Code"" varchar(64) NOT NULL UNIQUE,
                ""Category"" varchar(32) NOT NULL DEFAULT 'NaturalStone',
                ""NameAr"" varchar(128) NOT NULL,
                ""NameEn"" varchar(128) NOT NULL,
                ""OriginAr"" varchar(128) NOT NULL DEFAULT '',
                ""OriginEn"" varchar(128) NOT NULL DEFAULT '',
                ""BaseColorHex"" varchar(16) NOT NULL DEFAULT '#e8e3d5',
                ""Roughness"" double precision NOT NULL DEFAULT 0.78,
                ""Metalness"" double precision NOT NULL DEFAULT 0.04,
                ""UnitPriceJod"" numeric(18,2) NOT NULL DEFAULT 22.00,
                ""Unit"" varchar(16) NOT NULL DEFAULT 'm2',
                ""DefaultLengthCm"" double precision NOT NULL DEFAULT 50,
                ""DefaultWidthCm"" double precision NOT NULL DEFAULT 25,
                ""DefaultThicknessCm"" double precision NOT NULL DEFAULT 5,
                ""AbsorptionPercent"" double precision NOT NULL DEFAULT 2.5,
                ""CompressiveStrengthMpa"" double precision NOT NULL DEFAULT 65,
                ""IsActive"" boolean NOT NULL DEFAULT TRUE
            );
            CREATE TABLE IF NOT EXISTS ""MaterialFinishes"" (
                ""Id"" serial PRIMARY KEY,
                ""MaterialCatalogSpecId"" integer NOT NULL REFERENCES ""MaterialCatalogSpecs""(""Id"") ON DELETE CASCADE,
                ""Code"" varchar(64) NOT NULL,
                ""NameAr"" varchar(128) NOT NULL,
                ""NameEn"" varchar(128) NOT NULL,
                ""PatternType"" varchar(32) NOT NULL DEFAULT 'chiseled',
                ""NormalStrength"" double precision NOT NULL DEFAULT 1.0,
                ""RoughnessDelta"" double precision NOT NULL DEFAULT 0.0,
                ""PriceDeltaJod"" numeric(18,2) NOT NULL DEFAULT 0.00
            );";

        await _db.Database.ExecuteSqlRawAsync(sql, ct);

        if (!await _db.MaterialCatalogSpecs.AnyAsync(ct))
        {
            var seeds = BuildDefaultCatalog();
            _db.MaterialCatalogSpecs.AddRange(seeds);
            await _db.SaveChangesAsync(ct);
        }

        _initialized = true;
    }

    public async Task<List<MaterialCatalogDto>> GetAllActiveMaterialsAsync(CancellationToken ct = default)
    {
        await EnsureSeededAsync(ct);

        var items = await _db.MaterialCatalogSpecs
            .AsNoTracking()
            .Include(m => m.Finishes)
            .Where(m => m.IsActive)
            .OrderBy(m => m.Id)
            .ToListAsync(ct);

        return items.Select(m => new MaterialCatalogDto
        {
            Id = m.Id,
            Code = m.Code,
            Category = m.Category,
            NameAr = m.NameAr,
            NameEn = m.NameEn,
            OriginAr = m.OriginAr,
            OriginEn = m.OriginEn,
            BaseColorHex = m.BaseColorHex,
            Roughness = m.Roughness,
            Metalness = m.Metalness,
            UnitPriceJod = m.UnitPriceJod,
            Unit = m.Unit,
            DefaultLengthCm = m.DefaultLengthCm,
            DefaultWidthCm = m.DefaultWidthCm,
            DefaultThicknessCm = m.DefaultThicknessCm,
            AbsorptionPercent = m.AbsorptionPercent,
            CompressiveStrengthMpa = m.CompressiveStrengthMpa,
            Finishes = m.Finishes.OrderBy(f => f.Id).Select(f => new MaterialFinishDto
            {
                Id = f.Id,
                Code = f.Code,
                NameAr = f.NameAr,
                NameEn = f.NameEn,
                PatternType = f.PatternType,
                NormalStrength = f.NormalStrength,
                RoughnessDelta = f.RoughnessDelta,
                PriceDeltaJod = f.PriceDeltaJod
            }).ToList()
        }).ToList();
    }

    private static List<MaterialCatalogSpec> BuildDefaultCatalog()
    {
        List<MaterialFinish> StoneFinishes() => new()
        {
            new() { Code = "mufajjar", NameAr = "مفجّر (بارز)", NameEn = "Mufajjar (Split-Face)", PatternType = "chiseled", NormalStrength = 1.65, RoughnessDelta = 0.14, PriceDeltaJod = 2.50m },
            new() { Code = "tubzeh", NameAr = "طبزة (خشنة طبيعية)", NameEn = "Tubzeh (Rock-Face)", PatternType = "rockface", NormalStrength = 2.0, RoughnessDelta = 0.18, PriceDeltaJod = 3.00m },
            new() { Code = "masmoum", NameAr = "مسمسم (خطوط دقيقة)", NameEn = "Masmoum (Fine Chisel)", PatternType = "linear_groove", NormalStrength = 1.15, RoughnessDelta = 0.06, PriceDeltaJod = 2.00m },
            new() { Code = "matabba", NameAr = "مطبة (منقور ناعم)", NameEn = "Matabba (Bush-Hammered)", PatternType = "bushhammered", NormalStrength = 0.85, RoughnessDelta = 0.04, PriceDeltaJod = 1.50m },
            new() { Code = "polished", NameAr = "مجلي (ناعم عصري)", NameEn = "Polished / Honed", PatternType = "smooth", NormalStrength = 0.25, RoughnessDelta = -0.32, PriceDeltaJod = 0.00m }
        };

        return new List<MaterialCatalogSpec>
        {
            new()
            {
                Code = "stone_ruwaished", Category = "NaturalStone",
                NameAr = "حجر الرويشد (نخب أول)", NameEn = "Ruwaished Stone (Grade A)",
                OriginAr = "الرويشد - الأردن", OriginEn = "Ruwaished, Jordan",
                BaseColorHex = "#f1ece1", Roughness = 0.72, Metalness = 0.03,
                UnitPriceJod = 26.00m, Unit = "m2",
                DefaultLengthCm = 50, DefaultWidthCm = 25, DefaultThicknessCm = 5,
                AbsorptionPercent = 1.2, CompressiveStrengthMpa = 88,
                Finishes = StoneFinishes()
            },
            new()
            {
                Code = "stone_maan", Category = "NaturalStone",
                NameAr = "حجر معان الأبيض", NameEn = "Ma'an White Stone",
                OriginAr = "معان - الأردن", OriginEn = "Ma'an, Jordan",
                BaseColorHex = "#f7f5ef", Roughness = 0.68, Metalness = 0.03,
                UnitPriceJod = 24.00m, Unit = "m2",
                DefaultLengthCm = 50, DefaultWidthCm = 25, DefaultThicknessCm = 5,
                AbsorptionPercent = 1.6, CompressiveStrengthMpa = 82,
                Finishes = StoneFinishes()
            },
            new()
            {
                Code = "stone_hayyan", Category = "NaturalStone",
                NameAr = "حجر حيان (كريمي دافئ)", NameEn = "Hayyan Cream Stone",
                OriginAr = "المفرق - الأردن", OriginEn = "Mafraq, Jordan",
                BaseColorHex = "#e5d7be", Roughness = 0.78, Metalness = 0.02,
                UnitPriceJod = 20.50m, Unit = "m2",
                DefaultLengthCm = 50, DefaultWidthCm = 25, DefaultThicknessCm = 5,
                AbsorptionPercent = 2.4, CompressiveStrengthMpa = 72,
                Finishes = StoneFinishes()
            },
            new()
            {
                Code = "stone_ajloun", Category = "NaturalStone",
                NameAr = "حجر عجلون (بيج جبلي)", NameEn = "Ajloun Mountain Stone",
                OriginAr = "عجلون - الأردن", OriginEn = "Ajloun, Jordan",
                BaseColorHex = "#d8cab2", Roughness = 0.80, Metalness = 0.03,
                UnitPriceJod = 21.00m, Unit = "m2",
                DefaultLengthCm = 50, DefaultWidthCm = 25, DefaultThicknessCm = 5,
                AbsorptionPercent = 2.1, CompressiveStrengthMpa = 76,
                Finishes = StoneFinishes()
            },
            new()
            {
                Code = "stone_travertine", Category = "NaturalStone",
                NameAr = "حجر ترافرتين طبيعي", NameEn = "Natural Travertine",
                OriginAr = "إيطالي / تركي", OriginEn = "Italy / Turkey",
                BaseColorHex = "#d9c6a5", Roughness = 0.64, Metalness = 0.04,
                UnitPriceJod = 32.00m, Unit = "m2",
                DefaultLengthCm = 60, DefaultWidthCm = 30, DefaultThicknessCm = 3,
                AbsorptionPercent = 2.9, CompressiveStrengthMpa = 68,
                Finishes = StoneFinishes()
            },
            new()
            {
                Code = "stone_artificial_hd", Category = "ArtificialStone",
                NameAr = "حجر صناعي عالي الكثافة (خفيف الوزن)", NameEn = "High-Density Artificial Stone",
                OriginAr = "مصانع بلوكو - الأردن", OriginEn = "BLOCKO Certified, Jordan",
                BaseColorHex = "#ece8df", Roughness = 0.70, Metalness = 0.04,
                UnitPriceJod = 16.50m, Unit = "m2",
                DefaultLengthCm = 50, DefaultWidthCm = 25, DefaultThicknessCm = 3,
                AbsorptionPercent = 1.8, CompressiveStrengthMpa = 60,
                Finishes = StoneFinishes()
            },
            new()
            {
                Code = "roof_tile_spanish", Category = "RoofTile",
                NameAr = "قرميد إسباني فخاري مقاوم للعوامل", NameEn = "Spanish Terracotta Roof Tile",
                OriginAr = "إسبانيا", OriginEn = "Spain",
                BaseColorHex = "#b44c32", Roughness = 0.62, Metalness = 0.06,
                UnitPriceJod = 18.50m, Unit = "m2",
                DefaultLengthCm = 45, DefaultWidthCm = 28, DefaultThicknessCm = 2,
                AbsorptionPercent = 4.5, CompressiveStrengthMpa = 55,
                Finishes = new List<MaterialFinish>
                {
                    new() { Code = "terracotta_wave", NameAr = "متموج كلاسيكي (أحمر فخاري)", NameEn = "Classic Terracotta Wave", PatternType = "wave_tile", NormalStrength = 1.4, RoughnessDelta = 0.0, PriceDeltaJod = 0m },
                    new() { Code = "charcoal_matte", NameAr = "رمادي أنثراسيت مطفي", NameEn = "Anthracite Charcoal Matte", PatternType = "wave_tile", NormalStrength = 1.3, RoughnessDelta = 0.1, PriceDeltaJod = 2.00m }
                }
            },
            new()
            {
                Code = "glazing_double_lowe", Category = "Glazing",
                NameAr = "زجاج معماري دبل Low-E عازل حرارياً", NameEn = "Architectural Double Low-E Glazing",
                OriginAr = "أوروبي / أردني", OriginEn = "EU / Jordan",
                BaseColorHex = "#7dd3fc", Roughness = 0.08, Metalness = 0.18,
                UnitPriceJod = 65.00m, Unit = "m2",
                DefaultLengthCm = 200, DefaultWidthCm = 120, DefaultThicknessCm = 2.4,
                AbsorptionPercent = 0.0, CompressiveStrengthMpa = 120,
                Finishes = new List<MaterialFinish>
                {
                    new() { Code = "clear_lowe", NameAr = "شفاف عاكس للحرارة", NameEn = "Clear Low-E", PatternType = "glass_curtain", NormalStrength = 0.05, RoughnessDelta = 0.0, PriceDeltaJod = 0m },
                    new() { Code = "tinted_bronze", NameAr = "فاميه برونزي معماري", NameEn = "Architectural Bronze Tint", PatternType = "glass_curtain", NormalStrength = 0.05, RoughnessDelta = 0.02, PriceDeltaJod = 8.00m }
                }
            }
        };
    }
}
