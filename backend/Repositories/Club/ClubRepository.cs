using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.Club;

namespace UniVerse.Api.Repositories.Club;

public class ClubRepository
{
    private readonly AppDbContext _context;

    public ClubRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Models.Club.Club?> GetByIdAsync(int id)
        => await _context.Clubs.Include(c => c.StudentClubs).ThenInclude(sc => sc.Student).FirstOrDefaultAsync(c => c.Id == id);

    public async Task<Models.Club.Club?> GetByNameAsync(string name)
        => await _context.Clubs.FirstOrDefaultAsync(c => c.Name == name);

    public async Task<List<Models.Club.Club>> GetAllAsync()
        => await _context.Clubs.Include(c => c.StudentClubs).ThenInclude(sc => sc.Student).OrderBy(c => c.Name).ToListAsync();

    public async Task<Models.Club.Club> CreateAsync(Models.Club.Club club)
    {
        _context.Clubs.Add(club);
        await _context.SaveChangesAsync();
        return club;
    }

    public async Task UpdateAsync(Models.Club.Club club)
    {
        club.UpdatedAt = DateTime.UtcNow;
        _context.Clubs.Update(club);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var club = await _context.Clubs.FindAsync(id);
        if (club != null)
        {
            _context.Clubs.Remove(club);
            await _context.SaveChangesAsync();
        }
    }

    // ---- StudentClub operations ----

    public async Task<StudentClub?> GetMembershipAsync(int studentId, int clubId)
        => await _context.StudentClubs.FirstOrDefaultAsync(sc => sc.StudentId == studentId && sc.ClubId == clubId);

    public async Task<List<StudentClub>> GetStudentMembershipsAsync(int studentId)
        => await _context.StudentClubs.Include(sc => sc.Club).Where(sc => sc.StudentId == studentId).ToListAsync();

    public async Task<List<StudentClub>> GetClubMembersAsync(int clubId)
        => await _context.StudentClubs.Include(sc => sc.Student).Where(sc => sc.ClubId == clubId).ToListAsync();

    public async Task<StudentClub> AddMemberAsync(StudentClub membership)
    {
        _context.StudentClubs.Add(membership);
        await _context.SaveChangesAsync();
        return membership;
    }

    public async Task UpdateMembershipAsync(StudentClub membership)
    {
        _context.StudentClubs.Update(membership);
        await _context.SaveChangesAsync();
    }

    public async Task RemoveMemberAsync(int studentId, int clubId)
    {
        var membership = await GetMembershipAsync(studentId, clubId);
        if (membership != null)
        {
            _context.StudentClubs.Remove(membership);
            await _context.SaveChangesAsync();
        }
    }
}
