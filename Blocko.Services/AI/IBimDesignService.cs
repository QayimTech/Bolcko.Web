using System.Threading;
using System.Threading.Tasks;

namespace Blocko.Services.AI;

public interface IBimDesignService
{
    Task<string> SaveDesignAsync(AiDesignRequest request, AiBimResponse response, int? userId = null, CancellationToken ct = default);
    Task<AiBimResponse?> GetByShareCodeAsync(string shareCode, CancellationToken ct = default);
    Task<(bool Found, int LearnedObjectsCount)> ApproveDesignAsync(string shareCode, string? displayName = null, int trustWeight = 1, CancellationToken ct = default);
}
