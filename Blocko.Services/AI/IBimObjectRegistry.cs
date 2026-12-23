using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Bolcko.Domain.Entities.Calculator;

namespace Blocko.Services.AI;

public interface IBimObjectRegistry
{
    Task<int> LearnObjectsFromApprovedDesignAsync(Guid designId, AiBimResponse response, int trustWeight = 1, CancellationToken ct = default);
    Task<List<BimObjectLibraryItem>> GetApprovedObjectsAsync(string? objectType = null, int limit = 30, CancellationToken ct = default);
}
