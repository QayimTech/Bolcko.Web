using System;

namespace Bolcko.Domain.Entities.Calculator
{
    public class BimObjectLibraryItem
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string ObjectType { get; set; } = string.Empty; // tree, fence, gate, door, pool, pergola, fountain
        public string SubType { get; set; } = string.Empty;
        public string NameAr { get; set; } = string.Empty;
        public string NameEn { get; set; } = string.Empty;
        public string ColorHex { get; set; } = string.Empty;
        public string SpecJson { get; set; } = string.Empty;
        public int UsageCount { get; set; } = 1;
        public int ApprovalScore { get; set; } = 1;
        public int TrustTier { get; set; } = 1; // 1 = Guest/User, 5 = Verified Engineer, 10 = Ordered
        public int Version { get; set; } = 1;
        public bool IsGlobalApproved { get; set; } = true;
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
