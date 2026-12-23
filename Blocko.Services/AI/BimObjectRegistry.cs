using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Blocko.Persistence;
using Bolcko.Domain.Entities.Calculator;
using Microsoft.EntityFrameworkCore;

namespace Blocko.Services.AI;

public class BimObjectRegistry : IBimObjectRegistry
{
    private readonly BlockoDbContext _db;
    private static volatile bool _tablesEnsured;
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public BimObjectRegistry(BlockoDbContext db)
    {
        _db = db;
    }

    private async Task EnsureTablesAsync(CancellationToken ct)
    {
        if (_tablesEnsured) return;
        const string sql = @"
            CREATE TABLE IF NOT EXISTS ""BimObjectLibrary"" (
                ""Id"" uuid PRIMARY KEY,
                ""ObjectType"" varchar(32) NOT NULL,
                ""SubType"" varchar(64) NOT NULL DEFAULT '',
                ""NameAr"" varchar(160) NOT NULL DEFAULT '',
                ""NameEn"" varchar(160) NOT NULL DEFAULT '',
                ""ColorHex"" varchar(24) NOT NULL DEFAULT '',
                ""SpecJson"" text NOT NULL DEFAULT '',
                ""UsageCount"" integer NOT NULL DEFAULT 1,
                ""ApprovalScore"" integer NOT NULL DEFAULT 1,
                ""TrustTier"" integer NOT NULL DEFAULT 1,
                ""Version"" integer NOT NULL DEFAULT 1,
                ""IsGlobalApproved"" boolean NOT NULL DEFAULT TRUE,
                ""CreatedAtUtc"" timestamp with time zone NOT NULL DEFAULT NOW()
            );
            CREATE TABLE IF NOT EXISTS ""DesignObjectLinks"" (
                ""Id"" uuid PRIMARY KEY,
                ""BimDesignId"" uuid NOT NULL,
                ""BimObjectLibraryItemId"" uuid NOT NULL,
                ""ObjectVersion"" integer NOT NULL DEFAULT 1,
                ""PosX"" double precision NOT NULL DEFAULT 0,
                ""PosY"" double precision NOT NULL DEFAULT 0,
                ""PosZ"" double precision NOT NULL DEFAULT 0,
                ""RotationDeg"" double precision NOT NULL DEFAULT 0,
                ""OverrideJson"" text NOT NULL DEFAULT ''
            );";
        await _db.Database.ExecuteSqlRawAsync(sql, ct);
        _tablesEnsured = true;
    }

    public async Task<int> LearnObjectsFromApprovedDesignAsync(Guid designId, AiBimResponse response, int trustWeight = 1, CancellationToken ct = default)
    {
        await EnsureTablesAsync(ct);
        if (response?.SceneComponents == null || response.SceneComponents.Count == 0) return 0;

        int learned = 0;
        var weight = Math.Clamp(trustWeight, 1, 10);

        foreach (var comp in response.SceneComponents)
        {
            var type = (comp.Type ?? string.Empty).Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(type)) continue;
            var sub = (comp.SubType ?? string.Empty).Trim().ToLowerInvariant();
            var color = (comp.ColorHex ?? string.Empty).Trim().ToLowerInvariant();

            var existing = await _db.BimObjectLibrary
                .FirstOrDefaultAsync(x => x.ObjectType == type && x.SubType == sub && x.ColorHex == color, ct);

            BimObjectLibraryItem libItem;
            if (existing != null)
            {
                existing.UsageCount += 1;
                existing.ApprovalScore += weight;
                existing.TrustTier = Math.Max(existing.TrustTier, weight);
                libItem = existing;
            }
            else
            {
                libItem = new BimObjectLibraryItem
                {
                    Id = Guid.NewGuid(),
                    ObjectType = type,
                    SubType = sub,
                    NameAr = string.IsNullOrWhiteSpace(comp.Label) ? $"{type} ({sub})" : comp.Label,
                    NameEn = $"{type} {sub}".Trim(),
                    ColorHex = color,
                    SpecJson = JsonSerializer.Serialize(comp, JsonOpts),
                    UsageCount = 1,
                    ApprovalScore = weight,
                    TrustTier = weight,
                    Version = 1,
                    IsGlobalApproved = true,
                    CreatedAtUtc = DateTime.UtcNow
                };
                _db.BimObjectLibrary.Add(libItem);
            }

            _db.DesignObjectLinks.Add(new DesignObjectLink
            {
                Id = Guid.NewGuid(),
                BimDesignId = designId,
                BimObjectLibraryItemId = libItem.Id,
                ObjectVersion = libItem.Version,
                PosX = comp.PosX,
                PosY = comp.PosY,
                PosZ = comp.PosZ,
                RotationDeg = 0,
                OverrideJson = string.Empty
            });
            learned++;
        }

        await _db.SaveChangesAsync(ct);
        return learned;
    }

    public async Task<List<BimObjectLibraryItem>> GetApprovedObjectsAsync(string? objectType = null, int limit = 30, CancellationToken ct = default)
    {
        await EnsureTablesAsync(ct);
        var q = _db.BimObjectLibrary.AsNoTracking().Where(x => x.IsGlobalApproved);
        if (!string.IsNullOrWhiteSpace(objectType))
        {
            var norm = objectType.Trim().ToLowerInvariant();
            q = q.Where(x => x.ObjectType == norm);
        }
        return await q
            .OrderByDescending(x => x.ApprovalScore)
            .ThenByDescending(x => x.UsageCount)
            .Take(Math.Clamp(limit, 1, 100))
            .ToListAsync(ct);
    }
}
