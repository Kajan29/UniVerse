using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVerse.Api.DTOs.Club;
using UniVerse.Api.Services.Club;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ClubController : ControllerBase
{
    private readonly IClubService _clubService;

    public ClubController(IClubService clubService)
    {
        _clubService = clubService;
    }

    /// <summary>Get all clubs — accessible by any authenticated user</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var result = await _clubService.GetAllClubsAsync();
        return Ok(result.Data);
    }

    /// <summary>Get club by id</summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _clubService.GetClubByIdAsync(id);
        if (!result.Success) return NotFound(new { message = result.Message });
        return Ok(result.Data);
    }

    /// <summary>Get club members</summary>
    [HttpGet("{id}/members")]
    public async Task<IActionResult> GetMembers(int id)
    {
        var result = await _clubService.GetClubMembersAsync(id);
        if (!result.Success) return NotFound(new { message = result.Message });
        return Ok(result.Data);
    }

    /// <summary>Create club — Admin only</summary>
    [HttpPost]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> Create([FromBody] CreateClubDto dto)
    {
        var result = await _clubService.CreateClubAsync(dto, GetUserId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    /// <summary>Update club — Admin only</summary>
    [HttpPut("{id}")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateClubDto dto)
    {
        var result = await _clubService.UpdateClubAsync(id, dto, GetUserId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    /// <summary>Delete club — Admin only</summary>
    [HttpDelete("{id}")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _clubService.DeleteClubAsync(id, GetUserId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    /// <summary>Assign student to club — Admin only</summary>
    [HttpPost("members")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> AssignMember([FromBody] AssignClubMemberDto dto)
    {
        var result = await _clubService.AssignMemberAsync(dto, GetUserId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    /// <summary>Remove student from club — Admin only</summary>
    [HttpDelete("members/{studentId}/{clubId}")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> RemoveMember(int studentId, int clubId)
    {
        var result = await _clubService.RemoveMemberAsync(studentId, clubId, GetUserId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    /// <summary>Update member position (promote/demote) — Admin only</summary>
    [HttpPut("members/position")]
    [Authorize(Roles = "admin,superadmin")]
    public async Task<IActionResult> UpdatePosition([FromBody] UpdateClubPositionDto dto)
    {
        var result = await _clubService.UpdatePositionAsync(dto, GetUserId());
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    private int GetUserId()
    {
        var sub = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                  ?? User.FindFirst("sub")?.Value;
        return int.TryParse(sub, out var id) ? id : 0;
    }
}
