using System;
using System.Collections.Generic;
using System.Linq;

namespace Blocko.Services.Calculator;

public class MaterialQuantityRequest
{
    public string Category { get; set; } = "NaturalStone";
    public double BuildingWidthMeters { get; set; } = 16;
    public double BuildingDepthMeters { get; set; } = 16;
    public int Floors { get; set; } = 2;
    public double FloorHeightMeters { get; set; } = 3.2;
    public double PieceLengthCm { get; set; } = 50;
    public double PieceWidthCm { get; set; } = 25;
    public double PieceThicknessCm { get; set; } = 5;
    public decimal UnitPriceJod { get; set; } = 22m;
    public decimal FinishPriceDeltaJod { get; set; } = 0m;
    public double RoofSlopeDegrees { get; set; } = 25;
    public double WindowRatio { get; set; } = 0.22;
}

public class MaterialQuantityResult
{
    public string Category { get; set; } = string.Empty;
    public double NetAreaM2 { get; set; }
    public double GrossAreaWithWasteM2 { get; set; }
    public int EstimatedPieces { get; set; }
    public int CoursesCount { get; set; }
    public decimal EffectiveUnitPriceJod { get; set; }
    public decimal EstimatedTotalCostJod { get; set; }
    public string EngineeringNote { get; set; } = string.Empty;
}

public interface IMaterialQuantityStrategy
{
    bool CanHandle(string category);
    MaterialQuantityResult Calculate(MaterialQuantityRequest req);
}

public class StoneCladdingQuantityStrategy : IMaterialQuantityStrategy
{
    public bool CanHandle(string category) =>
        string.Equals(category, "NaturalStone", StringComparison.OrdinalIgnoreCase) ||
        string.Equals(category, "ArtificialStone", StringComparison.OrdinalIgnoreCase);

    public MaterialQuantityResult Calculate(MaterialQuantityRequest req)
    {
        var perimeter = 2.0 * (Math.Max(4, req.BuildingWidthMeters) + Math.Max(4, req.BuildingDepthMeters));
        var totalHeight = Math.Max(1, req.Floors) * Math.Max(2.6, req.FloorHeightMeters) + 1.0; // +1m parapet
        var grossFacade = perimeter * totalHeight;
        var netFacade = grossFacade * (1.0 - Math.Clamp(req.WindowRatio, 0.05, 0.55));
        var wasteFactor = string.Equals(req.Category, "ArtificialStone", StringComparison.OrdinalIgnoreCase) ? 1.05 : 1.08;
        var grossWithWaste = Math.Round(netFacade * wasteFactor, 1);

        var pieceAreaM2 = Math.Max(0.02, (req.PieceLengthCm / 100.0) * (req.PieceWidthCm / 100.0));
        var pieces = (int)Math.Ceiling(grossWithWaste / pieceAreaM2);
        var courses = (int)Math.Ceiling(totalHeight / Math.Max(0.15, req.PieceWidthCm / 100.0));
        var unitPrice = req.UnitPriceJod + req.FinishPriceDeltaJod;

        return new MaterialQuantityResult
        {
            Category = req.Category,
            NetAreaM2 = Math.Round(netFacade, 1),
            GrossAreaWithWasteM2 = grossWithWaste,
            EstimatedPieces = pieces,
            CoursesCount = courses,
            EffectiveUnitPriceJod = unitPrice,
            EstimatedTotalCostJod = Math.Round((decimal)grossWithWaste * unitPrice, 2),
            EngineeringNote = $"مداميك ارتفاع {req.PieceWidthCm:0} سم × سماكة {req.PieceThicknessCm:0} سم (شامل هالك {(wasteFactor - 1) * 100:0}%)"
        };
    }
}

public class RoofTileQuantityStrategy : IMaterialQuantityStrategy
{
    public bool CanHandle(string category) =>
        string.Equals(category, "RoofTile", StringComparison.OrdinalIgnoreCase);

    public MaterialQuantityResult Calculate(MaterialQuantityRequest req)
    {
        var footprint = Math.Max(16, req.BuildingWidthMeters * req.BuildingDepthMeters);
        var rad = Math.Clamp(req.RoofSlopeDegrees, 10, 45) * Math.PI / 180.0;
        var slopedArea = footprint / Math.Cos(rad);
        var grossWithWaste = Math.Round(slopedArea * 1.10, 1);
        var pieceAreaM2 = Math.Max(0.05, (req.PieceLengthCm / 100.0) * (req.PieceWidthCm / 100.0) * 0.78); // overlap
        var pieces = (int)Math.Ceiling(grossWithWaste / pieceAreaM2);
        var unitPrice = req.UnitPriceJod + req.FinishPriceDeltaJod;

        return new MaterialQuantityResult
        {
            Category = req.Category,
            NetAreaM2 = Math.Round(slopedArea, 1),
            GrossAreaWithWasteM2 = grossWithWaste,
            EstimatedPieces = pieces,
            CoursesCount = (int)Math.Ceiling(req.BuildingDepthMeters / 0.35),
            EffectiveUnitPriceJod = unitPrice,
            EstimatedTotalCostJod = Math.Round((decimal)grossWithWaste * unitPrice, 2),
            EngineeringNote = $"مساحة سطح مائل بزاوية {req.RoofSlopeDegrees:0}° شامل تداخل القرميد وهالك 10%"
        };
    }
}

public class GlazingQuantityStrategy : IMaterialQuantityStrategy
{
    public bool CanHandle(string category) =>
        string.Equals(category, "Glazing", StringComparison.OrdinalIgnoreCase);

    public MaterialQuantityResult Calculate(MaterialQuantityRequest req)
    {
        var perimeter = 2.0 * (Math.Max(4, req.BuildingWidthMeters) + Math.Max(4, req.BuildingDepthMeters));
        var totalHeight = Math.Max(1, req.Floors) * Math.Max(2.6, req.FloorHeightMeters);
        var glazingArea = Math.Round(perimeter * totalHeight * Math.Clamp(req.WindowRatio, 0.10, 0.70), 1);
        var grossWithWaste = Math.Round(glazingArea * 1.04, 1);
        var panelArea = Math.Max(0.5, (req.PieceLengthCm / 100.0) * (req.PieceWidthCm / 100.0));
        var panels = (int)Math.Ceiling(grossWithWaste / panelArea);
        var unitPrice = req.UnitPriceJod + req.FinishPriceDeltaJod;

        return new MaterialQuantityResult
        {
            Category = req.Category,
            NetAreaM2 = glazingArea,
            GrossAreaWithWasteM2 = grossWithWaste,
            EstimatedPieces = panels,
            CoursesCount = req.Floors,
            EffectiveUnitPriceJod = unitPrice,
            EstimatedTotalCostJod = Math.Round((decimal)grossWithWaste * unitPrice, 2),
            EngineeringNote = $"زجاج معماري دبل سماكة {req.PieceThicknessCm:0.#} سم بنسبة فتحات {req.WindowRatio * 100:0}%"
        };
    }
}

public class MaterialQuantityCalculatorFacade
{
    private readonly IEnumerable<IMaterialQuantityStrategy> _strategies;

    public MaterialQuantityCalculatorFacade(IEnumerable<IMaterialQuantityStrategy> strategies)
    {
        _strategies = strategies;
    }

    public MaterialQuantityResult Calculate(MaterialQuantityRequest req)
    {
        var strategy = _strategies.FirstOrDefault(s => s.CanHandle(req.Category))
                       ?? _strategies.First();
        return strategy.Calculate(req);
    }
}
