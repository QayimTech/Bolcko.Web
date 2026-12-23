using Bolcko.Web.App.Extensions;
using Bolcko.Web.App.Services;
using Hangfire;
using QuestPDF;
using Serilog;

// ============================================================================
// BOLCKO E-COMMERCE PLATFORM
// Main Application Entry Point
// ============================================================================
// Architecture: Clean Architecture with Extension Method Organization
// Principles: SOLID, DRY, Single Responsibility Principle
// ============================================================================

// Configure QuestPDF License (Community Edition)
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

// Configure File System Watcher for Container Environments
// Resolves inotify limit issues on Linux containers (e.g., Render)
ConfigureFileSystemWatcher();

try
{
    // Enable Npgsql legacy timestamp behavior to prevent PostgreSQL DateTime Utc/Unspecified type mismatch crashes
    AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

    Log.Information("Starting Bolcko.Web application...");

    var builder = WebApplication.CreateBuilder(args);
    builder.Services.AddHttpClient();
    builder.Services.AddScoped<Blocko.Services.AI.IAiConstructionService, Blocko.Services.AI.AiConstructionService>();
    builder.Services.AddScoped<Blocko.Services.AI.IBimObjectRegistry, Blocko.Services.AI.BimObjectRegistry>();
    builder.Services.AddScoped<Blocko.Services.AI.IBimDesignService, Blocko.Services.AI.BimDesignService>();
    builder.Services.AddScoped<Blocko.Services.Calculator.IMaterialSpecService, Blocko.Services.Calculator.MaterialSpecService>();
    builder.Services.AddScoped<Blocko.Services.Calculator.IMaterialQuantityStrategy, Blocko.Services.Calculator.StoneCladdingQuantityStrategy>();
    builder.Services.AddScoped<Blocko.Services.Calculator.IMaterialQuantityStrategy, Blocko.Services.Calculator.RoofTileQuantityStrategy>();
    builder.Services.AddScoped<Blocko.Services.Calculator.IMaterialQuantityStrategy, Blocko.Services.Calculator.GlazingQuantityStrategy>();
    builder.Services.AddScoped<Blocko.Services.Calculator.MaterialQuantityCalculatorFacade>();
    builder.Services.AddScoped<Blocko.Services.Security.ITurnstileService, Blocko.Services.Security.TurnstileService>();

    // =========================================================================
    // STEP 1: Configure Logging
    // =========================================================================
    builder.ConfigureSerilogLogging();

    // =========================================================================
    // STEP 2: Configure Core Application Services
    // =========================================================================
    const long maxRequestSize = 500 * 1024 * 1024; // 500 MB for bulk imports

    builder.Services.AddCoreServices(
        builder.Configuration, 
        builder.Environment.ContentRootPath);

    builder.Services.AddWebLayerServices(builder.Configuration);
    
    builder.Services.AddConfigurationSettings(builder.Configuration);
    
    builder.Services.ConfigureRequestSizeLimits(maxRequestSize);
    
    builder.ConfigureKestrelLimits(maxRequestSize);
    
    builder.Services.AddSessionServices();

    // Register our LogCleanupService for dependency injection
    builder.Services.AddTransient<LogCleanupService>();
    builder.Services.AddTransient<Bolcko.Web.App.Jobs.IFinancingAutomationJobs, Bolcko.Web.App.Jobs.FinancingAutomationJobs>();

    // =========================================================================
    // STEP 2b: Configure Performance Optimizations (NEW)
    // =========================================================================
    builder.Services.AddAdvancedCompression();
    builder.Services.AddMarkupMinification();
    builder.Services.AddAdvancedResponseCaching();

    // =========================================================================
    // STEP 3: Build Application
    // =========================================================================
    var app = builder.Build();

    // =========================================================================
    // STEP 4: Configure Middleware Pipeline
    // =========================================================================
    // Order is critical - each middleware builds upon the previous
    
    // Performance middleware (MUST be first)
    app.UseAdvancedCompression();
    app.UseAdvancedResponseCaching();
    
    app.UseSwaggerDocumentation();
    app.UseEnvironmentSpecificMiddleware();
    app.UseSecurityMiddleware();
    app.UsePerformanceAndSecurityHeaders();
    app.UseMiddleware<Bolcko.Web.App.Middleware.SecurityAndTrafficMiddleware>();
    app.UseStaticFilesWithCaching();
    app.UseFirstRunSetupMiddleware();
    app.UseSessionMiddleware();
    app.UseLocalizationMiddleware();
    app.UseSecurityPipeline();
    app.UseHangfireDashboardMiddleware();
    
    // HTML Minification (MUST be last in pipeline before endpoints)
    app.UseMarkupMinification();

    // =========================================================================
    // STEP 5: Initialize Database
    // =========================================================================
    await app.InitializeDatabaseAsync();

    // Schedule recurring log cleanup job (runs daily at midnight UTC)
    RecurringJob.AddOrUpdate<LogCleanupService>(
        "daily-log-cleanup", 
        service => service.CleanOldLogsAsync(12), 
        Cron.Daily);

    // Schedule recurring live market commodity prices sync (runs hourly)
    RecurringJob.AddOrUpdate<Blocko.Services.Interfaces.Category.IMarketPriceService>(
        "hourly-market-prices-sync",
        service => service.SyncLiveGlobalMarketPricesAsync(),
        Cron.Hourly);

    // Schedule recurring daily Murabaha repayment & yield settlement (runs daily at 1:00 AM UTC)
    RecurringJob.AddOrUpdate<Bolcko.Web.App.Jobs.IFinancingAutomationJobs>(
        "daily-repayments-yield-distribution",
        job => job.ProcessDailyRepaymentsAndYieldDistributionAsync(),
        Cron.Daily(1));

    // =========================================================================
    // STEP 6: Map Endpoints
    // =========================================================================
    app.MapApplicationEndpoints();
    app.MapSitemapEndpoint();
    app.MapDocumentEndpoints();

    // =========================================================================
    // STEP 7: Run Application
    // =========================================================================
    Log.Information("Bolcko.Web application configured successfully. Starting...");
    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    await Log.CloseAndFlushAsync();
}

// ============================================================================
// Helper Methods
// ============================================================================

/// <summary>
/// Configures file system watcher for container environments
/// Prevents inotify limit issues on Linux containers
/// </summary>
static void ConfigureFileSystemWatcher()
{
    Environment.SetEnvironmentVariable("DOTNET_USE_POLLING_FILE_WATCHER", "1");
    Environment.SetEnvironmentVariable("DOTNET_HS_POLLING_FILE_WATCHER", "1");
}
