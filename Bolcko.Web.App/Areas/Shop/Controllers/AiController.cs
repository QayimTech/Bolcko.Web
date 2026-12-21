using Microsoft.AspNetCore.Mvc;

namespace Bolcko.Web.App.Areas.Shop.Controllers;

[Area("Shop")]
public class AiController : Controller
{
    [HttpGet]
    [Route("ai")]
    [Route("technology")]
    [Route("Shop/AI")]
    public IActionResult Index()
    {
        return View("~/Areas/Shop/Views/Home/AI.cshtml");
    }
}
