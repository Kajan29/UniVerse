// TODO: Implement FeeController - Fee management endpoints
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FeeController : ControllerBase
{
    // TODO: Inject IFeeService

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAllFees()
    {
        // TODO: Implement get all fees
        throw new NotImplementedException();
    }

    [HttpGet("student/{studentId}")]
    public async Task<IActionResult> GetStudentFees(int studentId)
    {
        // TODO: Implement get student fees
        throw new NotImplementedException();
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateFee()
    {
        // TODO: Implement create fee
        throw new NotImplementedException();
    }

    [HttpPost("payment")]
    public async Task<IActionResult> MakePayment()
    {
        // TODO: Implement make payment
        throw new NotImplementedException();
    }

    [HttpGet("payments/student/{studentId}")]
    public async Task<IActionResult> GetStudentPayments(int studentId)
    {
        // TODO: Implement get student payments
        throw new NotImplementedException();
    }

    [HttpGet("pending")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetPendingFees()
    {
        // TODO: Implement get pending fees
        throw new NotImplementedException();
    }

    [HttpGet("report")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetFeeReport()
    {
        // TODO: Implement fee report
        throw new NotImplementedException();
    }
}
