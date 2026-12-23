using System;
using System.Security.Cryptography;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Blocko.Persistence;
using Bolcko.Domain.Entities.Calculator;
using Microsoft.EntityFrameworkCore;

namespace Blocko.Services.AI;

public class BimDesignService : IBimDesignService
{
    private readonly BlockoDbContext _db;
    private readonly IBimObjectRegistry _objectRegistry;
    private static volatile bool _tableEnsured;
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    public BimDesignService(BlockoDbContext db, IBimObjectRegistry objectRegistry)
    {
        _db = db;
        _objectRegistry = objectRegistry;
    }

    private async Task EnsureTableAsync(CancellationToken ct)
    {
        if (_tableEnsured) return;
        const string sql = @"
            CREATE TABLE IF NOT EXISTS ""BimDesigns"" (
                ""Id"" uuid PRIMARY KEY,
                ""ShareCode"" varchar(24) NOT NULL UNIQUE,
                ""DisplayName"" varchar(160) NOT NULL DEFAULT '',
                ""Status"" varchar(24) NOT NULL DEFAULT 'Draft',
                ""SchemaVersion"" integer NOT NULL DEFAULT 2,
                ""Prompt"" text NOT NULL DEFAULT '',
                ""CountryCode"" varchar(32) NOT NULL DEFAULT 'JO',
                ""SceneJson"" text NOT NULL DEFAULT '',
                ""BoqJson"" text NOT NULL DEFAULT '',
                ""ProviderUsed"" varchar(128) NOT NULL DEFAULT '',
                ""CreatedAtUtc"" timestamp with time zone NOT NULL DEFAULT NOW(),
                ""ApprovedAtUtc"" timestamp with time zone NULL,
                ""UserId"" integer NULL
            );
            ALTER TABLE ""BimDesigns"" ADD COLUMN IF NOT EXISTS ""DisplayName"" varchar(160) NOT NULL DEFAULT '';
            ALTER TABLE ""BimDesigns"" ADD COLUMN IF NOT EXISTS ""Status"" varchar(24) NOT NULL DEFAULT 'Draft';
            ALTER TABLE ""BimDesigns"" ADD COLUMN IF NOT EXISTS ""SchemaVersion"" integer NOT NULL DEFAULT 2;
            ALTER TABLE ""BimDesigns"" ADD COLUMN IF NOT EXISTS ""ApprovedAtUtc"" timestamp with time zone NULL;
            CREATE INDEX IF NOT EXISTS ""IX_BimDesigns_ShareCode"" ON ""BimDesigns"" (""ShareCode"");";
        await _db.Database.ExecuteSqlRawAsync(sql, ct);
        _tableEnsured = true;
    }

    public async Task<string> SaveDesignAsync(AiDesignRequest request, AiBimResponse response, int? userId = null, CancellationToken ct = default)
    {
        await EnsureTableAsync(ct);

        var shareCode = GenerateShareCode();
        response.ShareCode = shareCode;

        var entity = new BimDesign
        {
            Id = Guid.NewGuid(),
            ShareCode = shareCode,
            DisplayName = response.Building?.Title ?? string.Empty,
            Status = "Draft",
            SchemaVersion = 2,
            Prompt = request.Prompt ?? string.Empty,
            CountryCode = request.CountryCode ?? "JO",
            SceneJson = JsonSerializer.Serialize(response, JsonOpts),
            BoqJson = JsonSerializer.Serialize(response.BoqItems, JsonOpts),
            ProviderUsed = response.ProviderUsed ?? string.Empty,
            CreatedAtUtc = DateTime.UtcNow,
            UserId = userId
        };

        _db.BimDesigns.Add(entity);
        await _db.SaveChangesAsync(ct);
        return shareCode;
    }

    public async Task<AiBimResponse?> GetByShareCodeAsync(string shareCode, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(shareCode)) return null;
        await EnsureTableAsync(ct);

        var normalized = shareCode.Trim().ToUpperInvariant();
        var entity = await _db.BimDesigns
            .AsNoTracking()
            .FirstOrDefaultAsync(d => d.ShareCode == normalized, ct);

        if (entity == null || string.IsNullOrWhiteSpace(entity.SceneJson))
            return null;

        var response = JsonSerializer.Deserialize<AiBimResponse>(entity.SceneJson, JsonOpts);
        if (response != null)
        {
            response.ShareCode = entity.ShareCode;
            response.Success = true;
        }
        return response;
    }

    public async Task<(bool Found, int LearnedObjectsCount)> ApproveDesignAsync(string shareCode, string? displayName = null, int trustWeight = 1, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(shareCode)) return (false, 0);
        await EnsureTableAsync(ct);

        var normalized = shareCode.Trim().ToUpperInvariant();
        var entity = await _db.BimDesigns.FirstOrDefaultAsync(d => d.ShareCode == normalized, ct);
        if (entity == null) return (false, 0);

        entity.Status = "Approved";
        entity.ApprovedAtUtc = DateTime.UtcNow;
        if (!string.IsNullOrWhiteSpace(displayName))
        {
            entity.DisplayName = displayName.Trim().Length > 150 ? displayName.Trim()[..150] : displayName.Trim();
        }
        await _db.SaveChangesAsync(ct);

        var learned = 0;
        if (!string.IsNullOrWhiteSpace(entity.SceneJson))
        {
            var parsed = JsonSerializer.Deserialize<AiBimResponse>(entity.SceneJson, JsonOpts);
            if (parsed != null)
            {
                learned = await _objectRegistry.LearnObjectsFromApprovedDesignAsync(entity.Id, parsed, trustWeight, ct);
            }
        }
        return (true, learned);
    }

    private static string GenerateShareCode()
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        Span<char> chars = stackalloc char[6];
        Span<byte> bytes = stackalloc byte[6];
        RandomNumberGenerator.Fill(bytes);
        for (int i = 0; i < 6; i++)
        {
            chars[i] = alphabet[bytes[i] % alphabet.Length];
        }
        return $"BLK-{new string(chars)}";
    }
}
