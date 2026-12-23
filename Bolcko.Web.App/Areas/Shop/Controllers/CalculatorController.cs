using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Blocko.Services.Interfaces;
using Bolcko.Domain.Interfaces;
using Bolcko.Domain.Entities.Catalog.DTOs;

namespace Bolcko.Web.App.Areas.Shop.Controllers
{
    [Area("Shop")]
    public class CalculatorController : Controller
    {
        private readonly IServiceManager _serviceManager;
        private readonly IUnitOfWork _uow;
        private readonly Blocko.Services.AI.IAiConstructionService _aiService;
        private readonly Blocko.Services.AI.IBimDesignService _bimDesignService;
        private readonly Blocko.Services.AI.IBimObjectRegistry _objectRegistry;
        private readonly Blocko.Services.Calculator.IMaterialSpecService _materialSpecService;
        private readonly Blocko.Services.Calculator.MaterialQuantityCalculatorFacade _quantityFacade;
        private readonly Microsoft.Extensions.Configuration.IConfiguration _config;

        public CalculatorController(
            IServiceManager serviceManager,
            IUnitOfWork uow,
            Blocko.Services.AI.IAiConstructionService aiService,
            Blocko.Services.AI.IBimDesignService bimDesignService,
            Blocko.Services.AI.IBimObjectRegistry objectRegistry,
            Blocko.Services.Calculator.IMaterialSpecService materialSpecService,
            Blocko.Services.Calculator.MaterialQuantityCalculatorFacade quantityFacade,
            Microsoft.Extensions.Configuration.IConfiguration config)
        {
            _serviceManager = serviceManager;
            _uow = uow;
            _aiService = aiService;
            _bimDesignService = bimDesignService;
            _objectRegistry = objectRegistry;
            _materialSpecService = materialSpecService;
            _quantityFacade = quantityFacade;
            _config = config;
        }

        [HttpGet]
        [Route("Shop/Calculator/GetStyles")]
        public async Task<IActionResult> GetStyles(CancellationToken ct)
        {
            var connStr = _config.GetConnectionString("DefaultConnection");
            await using var conn = new Npgsql.NpgsqlConnection(connStr);
            await conn.OpenAsync(ct);
            await EnsureBcnfBimTablesAsync(conn, ct);
            var list = new System.Collections.Generic.List<object>();
            await using var cmd = new Npgsql.NpgsqlCommand(
                @"SELECT ""Code"", ""NameAr"", ""NameEn"", ""DefaultWidthMeters"", ""DefaultDepthMeters"", ""DefaultFloors"", ""DefaultSlabSystem"", ""DefaultStoneQuarry"" FROM ""ArchitecturalStyles"" WHERE ""IsActive"" = TRUE ORDER BY ""Id""", conn);
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
            {
                list.Add(new {
                    code = r.GetString(0), nameAr = r.GetString(1), nameEn = r.GetString(2),
                    widthMeters = r.GetDouble(3), depthMeters = r.GetDouble(4), floors = r.GetInt32(5),
                    slabSystem = r.GetString(6), stoneQuarry = r.GetString(7)
                });
            }
            return Ok(list);
        }

        private static async Task EnsureBcnfBimTablesAsync(Npgsql.NpgsqlConnection conn, CancellationToken ct)
        {
            const string sql = @"
                CREATE TABLE IF NOT EXISTS ""ArchitecturalStyles"" (
                    ""Id"" SERIAL PRIMARY KEY,
                    ""Code"" VARCHAR(40) NOT NULL UNIQUE,
                    ""NameAr"" VARCHAR(120) NOT NULL,
                    ""NameEn"" VARCHAR(120) NOT NULL,
                    ""DefaultWidthMeters"" DOUBLE PRECISION NOT NULL,
                    ""DefaultDepthMeters"" DOUBLE PRECISION NOT NULL,
                    ""DefaultFloors"" INT NOT NULL,
                    ""DefaultSlabSystem"" VARCHAR(40) NOT NULL,
                    ""DefaultStoneQuarry"" VARCHAR(40) NOT NULL,
                    ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE
                );
                CREATE TABLE IF NOT EXISTS ""AiBimDesigns"" (
                    ""Id"" SERIAL PRIMARY KEY,
                    ""StyleId"" INT NOT NULL REFERENCES ""ArchitecturalStyles""(""Id""),
                    ""PromptText"" TEXT NOT NULL,
                    ""BuildingCode"" VARCHAR(40) NOT NULL,
                    ""WidthMeters"" DOUBLE PRECISION NOT NULL,
                    ""DepthMeters"" DOUBLE PRECISION NOT NULL,
                    ""Floors"" INT NOT NULL,
                    ""FloorHeightMeters"" DOUBLE PRECISION NOT NULL,
                    ""SlabSystem"" VARCHAR(40) NOT NULL,
                    ""SlabThicknessMeters"" DOUBLE PRECISION NOT NULL,
                    ""CreatedAt"" TIMESTAMP NOT NULL DEFAULT NOW()
                );
                CREATE TABLE IF NOT EXISTS ""AiBimBoqItems"" (
                    ""Id"" SERIAL PRIMARY KEY,
                    ""DesignId"" INT NOT NULL REFERENCES ""AiBimDesigns""(""Id"") ON DELETE CASCADE,
                    ""MaterialName"" VARCHAR(200) NOT NULL,
                    ""Quantity"" VARCHAR(60) NOT NULL,
                    ""Unit"" VARCHAR(60) NOT NULL,
                    ""CodeRationale"" TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS ""AiBimSceneComponents"" (
                    ""Id"" SERIAL PRIMARY KEY,
                    ""DesignId"" INT NOT NULL REFERENCES ""AiBimDesigns""(""Id"") ON DELETE CASCADE,
                    ""ComponentType"" VARCHAR(40) NOT NULL,
                    ""PosX"" DOUBLE PRECISION NOT NULL,
                    ""PosY"" DOUBLE PRECISION NOT NULL,
                    ""PosZ"" DOUBLE PRECISION NOT NULL,
                    ""Width"" DOUBLE PRECISION NOT NULL,
                    ""Depth"" DOUBLE PRECISION NOT NULL,
                    ""Height"" DOUBLE PRECISION NOT NULL,
                    ""ColorHex"" VARCHAR(20) NOT NULL
                );
                INSERT INTO ""ArchitecturalStyles"" (""Code"", ""NameAr"", ""NameEn"", ""DefaultWidthMeters"", ""DefaultDepthMeters"", ""DefaultFloors"", ""DefaultSlabSystem"", ""DefaultStoneQuarry"")
                VALUES
                    ('classic', 'فيلا كلاسيك', 'Classic Villa', 16, 16, 2, 'Ribbed', 'ruwaished'),
                    ('modern', 'فيلا مودرن', 'Modern Villa', 18, 18, 2, 'Flat', 'maan'),
                    ('l_shape', 'حرف L وفناء', 'L-Shape Courtyard', 21, 21, 1, 'Ribbed', 'ruwaished'),
                    ('apartment', 'عمارة متعددة', 'Multi-Story Building', 24, 24, 4, 'Flat', 'maan')
                ON CONFLICT (""Code"") DO NOTHING;";
            await using var cmd = new Npgsql.NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        [HttpPost]
        [Route("Shop/Calculator/AiGenerateBim")]
        public async Task<IActionResult> AiGenerateBim([FromBody] Blocko.Services.AI.AiDesignRequest request, CancellationToken ct)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Prompt))
            {
                return BadRequest(new { success = false, message = "Prompt is required." });
            }
            var result = await _aiService.GenerateBimAndBoqAsync(request, ct);
            if (result.Success)
            {
                try
                {
                    await _bimDesignService.SaveDesignAsync(request, result, null, ct);
                }
                catch { /* Non-blocking persistence */ }
            }
            return Ok(result);
        }

        [HttpGet]
        [Route("Shop/Calculator/GetDesign")]
        public async Task<IActionResult> GetDesign([FromQuery] string code, CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(code))
            {
                return BadRequest(new { success = false, message = "Design code is required." });
            }
            var design = await _bimDesignService.GetByShareCodeAsync(code, ct);
            if (design == null)
            {
                return NotFound(new { success = false, message = "Design not found." });
            }
            return Ok(design);
        }

        [HttpPost]
        [Route("Shop/Calculator/ApproveDesign")]
        public async Task<IActionResult> ApproveDesign([FromBody] ApproveDesignRequestDto req, CancellationToken ct)
        {
            if (req == null || string.IsNullOrWhiteSpace(req.ShareCode))
                return BadRequest(new { success = false, message = "ShareCode is required." });

            var (found, learnedCount) = await _bimDesignService.ApproveDesignAsync(req.ShareCode, req.DisplayName, req.TrustWeight <= 0 ? 1 : req.TrustWeight, ct);
            if (!found) return NotFound(new { success = false, message = "Design not found." });

            return Ok(new { success = true, shareCode = req.ShareCode, status = "Approved", learnedObjectsCount = learnedCount });
        }

        [HttpGet]
        [Route("Shop/Calculator/ObjectLibrary")]
        public async Task<IActionResult> GetObjectLibrary([FromQuery] string? type, CancellationToken ct)
        {
            var items = await _objectRegistry.GetApprovedObjectsAsync(type, 40, ct);
            return Ok(new { success = true, count = items.Count, objects = items });
        }

        public class ApproveDesignRequestDto
        {
            public string ShareCode { get; set; } = string.Empty;
            public string? DisplayName { get; set; }
            public int TrustWeight { get; set; } = 1;
        }

        [HttpGet]
        [Route("Shop/Calculator/Materials")]
        public async Task<IActionResult> GetMaterials(CancellationToken ct)
        {
            var materials = await _materialSpecService.GetAllActiveMaterialsAsync(ct);
            return Ok(new { success = true, materials });
        }

        [HttpPost]
        [Route("Shop/Calculator/CalculateMaterial")]
        public IActionResult CalculateMaterial([FromBody] Blocko.Services.Calculator.MaterialQuantityRequest req)
        {
            if (req == null) return BadRequest(new { success = false });
            var res = _quantityFacade.Calculate(req);
            return Ok(new { success = true, result = res });
        }

        [HttpGet]
        [Route("calculator")]
        [Route("Shop/Calculator")]
        [Route("Shop/Calculator/Index")]
        public async Task<IActionResult> Index()
        {
            var defaultReq = new ConstructionEstimateRequestDto
            {
                BuiltUpAreaSquareMeters = 250,
                NumberOfFloors = 2,
                BuildingType = "Residential",
                FoundationType = "IsolatedFootings",
                City = "Amman",
                ColumnBarsCount = "6Bars",
                RebarDensityGrade = "Standard",
                SlabSystem = "Ribbed",
                EnableStoneModule = true,
                StoneFacadesCount = 4,
                StoneType = "Natural_Ruwaished",
                StoneFinish = "Mufajjar",
                IncludeCorniceBelt = true,
                WindowFramesCount = 8,
                EntranceColumnsCount = 2,
                HybridArtificialTrim = false,
                IncludeStoneInstallation = true
            };

            var estimate = await _serviceManager.MarketPriceService.CalculateEstimateAsync(defaultReq);
            ViewBag.Prices = await _serviceManager.MarketPriceService.GetMarketPricesDtoAsync();
            ViewBag.BaselineRates = await _serviceManager.MarketPriceService.GetBaselineMaterialRatesAsync();
            ViewBag.FAQs = await _serviceManager.FAQService.GetActiveFAQsByPageAsync("Calculator");
            ViewBag.DefaultReq = defaultReq;
            ViewBag.CalculatorConfig = await _serviceManager.MarketPriceService.GetCalculatorConfigurationAsync();

            return View(estimate);
        }

        [HttpPost]
        [Route("Shop/Calculator/OrderSampleBox")]
        public async Task<IActionResult> OrderSampleBox([FromBody] SampleBoxRequestDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.FullName) || string.IsNullOrWhiteSpace(dto.Phone))
            {
                return Json(new { success = false, message = "يرجى تعبئة الاسم ورقم الهاتف وموقع التوصيل للمتابعة." });
            }

            var trackingCode = "SMP-" + DateTime.UtcNow.ToString("yyMMdd") + "-" + Random.Shared.Next(1000, 9999);

            var tender = new Bolcko.Domain.Entities.Tender.Tender
            {
                TenderTitle = $"طلب صندوق عينة حجر معتمد ({dto.StoneType}) - {trackingCode}",
                TenderDescription = $"طلب صندوق عينة حجر 15×15 سم معتمد مع باركود فحص جودة.\n" +
                                  $"نوع الحجر: {dto.StoneType}\n" +
                                  $"النقشة: {dto.StoneFinish}\n" +
                                  $"المستلم: {dto.FullName} ({dto.Phone})\n" +
                                  $"الموقع: {dto.City} - {dto.DeliveryAddress}\n" +
                                  $"كلفة العينة: {dto.SamplePriceJod:N2} د.أ (مستردة بالكامل وتُخصم من الفاتورة النهائية)\n" +
                                  $"نظام الحماية: BLOCKO Escrow Quality Protection",
                GuestName = dto.FullName,
                GuestPhone = dto.Phone,
                GuestCity = dto.City,
                RequestDate = DateTime.UtcNow,
                Status = Bolcko.Domain.Enums.TenderStatus.Pending,
                TotalQuotedAmount = dto.SamplePriceJod,
                Notes = $"TrackingCode: {trackingCode} | Type: StoneSampleBox | EscrowProtected: True"
            };

            tender.Items.Add(new Bolcko.Domain.Entities.Tender.TenderItem
            {
                ProductName = $"صندوق عينة حجر معتمد ({dto.StoneType} - {dto.StoneFinish})",
                RequestedQuantity = 1,
                Unit = "عينة 15×15 سم",
                ProposedPricePerUnit = dto.SamplePriceJod,
                SubtotalItem = dto.SamplePriceJod
            });

            await _uow.Tenders.AddAsync(tender);
            await _uow.SaveChangesAsync();

            return Json(new
            {
                success = true,
                trackingCode = trackingCode,
                stoneType = dto.StoneType,
                message = "تم تسجيل طلب صندوق العينة بنجاح! سيتواصل معك قسم الفحص والجودة لتنسيق توصيل العينة لموقعك."
            });
        }

        [HttpPost]
        [Route("Shop/Calculator/RequestShowroomPass")]
        public async Task<IActionResult> RequestShowroomPass([FromBody] ShowroomPassRequestDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.FullName) || string.IsNullOrWhiteSpace(dto.Phone))
            {
                return Json(new { success = false, message = "يرجى تعبئة الاسم ورقم الهاتف لإصدار تصريح المعاينة." });
            }

            var passNumber = "PASS-" + DateTime.UtcNow.ToString("yyMMdd") + "-" + Random.Shared.Next(1000, 9999);

            var tender = new Bolcko.Domain.Entities.Tender.Tender
            {
                TenderTitle = $"تذكرة معاينة معرض حجر مشفرة ({dto.StoneType}) - {passNumber}",
                TenderDescription = $"تصريح رسمي لمعاينة ساحات ومعارض الحجر المعتمدة لدى بلكو.\n" +
                                  $"رقم التذكرة: {passNumber}\n" +
                                  $"الاسم: {dto.FullName} ({dto.Phone})\n" +
                                  $"المدينة: {dto.City}\n" +
                                  $"تاريخ الزيارة التقديري: {dto.PreferredDate:yyyy-MM-dd}\n" +
                                  $"المساحة المتوقعة: {dto.EstimatedAreaM2} م²\n" +
                                  $"الضمان: الدفع والتعاقد يتم حصراً عبر حساب الضمان (BLOCKO Escrow) للاستفادة من الكفالة والأسعار التفضيلية.",
                GuestName = dto.FullName,
                GuestPhone = dto.Phone,
                GuestCity = dto.City,
                RequestDate = DateTime.UtcNow,
                Status = Bolcko.Domain.Enums.TenderStatus.Pending,
                Notes = $"PassNumber: {passNumber} | Type: ShowroomPass | EscrowGuaranteed: True"
            };

            await _uow.Tenders.AddAsync(tender);
            await _uow.SaveChangesAsync();

            return Json(new
            {
                success = true,
                passNumber = passNumber,
                preferredDate = dto.PreferredDate.ToString("yyyy-MM-dd"),
                message = "تم إصدار تذكرة المعاينة المشفرة بنجاح! يمكنك إبراز الـ QR Code عند زيارة المعرض."
            });
        }
    }
}