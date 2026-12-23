using System;

namespace Bolcko.Domain.Entities.Calculator
{
    public class DesignObjectLink
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid BimDesignId { get; set; }
        public Guid BimObjectLibraryItemId { get; set; }
        public int ObjectVersion { get; set; } = 1;
        public double PosX { get; set; }
        public double PosY { get; set; }
        public double PosZ { get; set; }
        public double RotationDeg { get; set; }
        public string OverrideJson { get; set; } = string.Empty;
    }
}
