using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class StudentRepository
{
    private readonly AppDbContext _context;

    public StudentRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Student?> GetByIdAsync(int id)
        => await _context.Students.Include(s => s.StudentClubs).ThenInclude(sc => sc.Club).FirstOrDefaultAsync(s => s.Id == id);

    public async Task<Student?> GetByEmailAsync(string email)
        => await _context.Students.Include(s => s.StudentClubs).ThenInclude(sc => sc.Club).FirstOrDefaultAsync(s => s.Email == email);

    public async Task<Student?> GetByUsernameAsync(string username)
        => await _context.Students.FirstOrDefaultAsync(s => s.Username == username);

    public async Task<Student?> GetByStudentIdAsync(string studentId)
        => await _context.Students.FirstOrDefaultAsync(s => s.StudentId == studentId);

    public async Task<List<Student>> GetAllAsync()
        => await _context.Students.Include(s => s.StudentClubs).ThenInclude(sc => sc.Club).OrderByDescending(s => s.CreatedAt).ToListAsync();

    public async Task<bool> EmailExistsAsync(string email)
        => await _context.Students.AnyAsync(s => s.Email == email);

    public async Task<bool> UsernameExistsAsync(string username)
        => await _context.Students.AnyAsync(s => s.Username == username);

    public async Task<int> CountAsync()
        => await _context.Students.CountAsync();

    public async Task<Student> CreateAsync(Student student)
    {
        _context.Students.Add(student);
        await _context.SaveChangesAsync();
        return student;
    }

    public async Task UpdateAsync(Student student)
    {
        student.UpdatedAt = DateTime.UtcNow;
        _context.Students.Update(student);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var student = await _context.Students.FindAsync(id);
        if (student != null)
        {
            _context.Students.Remove(student);
            await _context.SaveChangesAsync();
        }
    }
}
