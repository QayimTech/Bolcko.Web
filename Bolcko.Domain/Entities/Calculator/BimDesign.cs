using System;

namespace Bolcko.Domain.Entities.Calculator
{
    public class BimDesign
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string ShareCode { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string Status { get; set; } = "Draft"; // Draft, Approved, Ordered
        public int SchemaVersion { get; set; } = 2;
        public string Prompt { get; set; } = string.Empty;
        public string CountryCode { get; set; } = "JO";
        public string SceneJson { get; set; } = string.Empty;
        public string BoqJson { get; set; } = string.Empty;
        public string ProviderUsed { get; set; } = string.Empty;
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
        public DateTime? ApprovedAtUtc { get; set; }
        public int? UserId { get; set; }
    }
}
