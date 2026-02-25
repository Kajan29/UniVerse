using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Models.Academic;
using UniVerse.Api.Models.Library;
using UniVerse.Api.Models.Finance;
using UniVerse.Api.Models.Club;

namespace UniVerse.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // Authentication tables
    public DbSet<Student> Students { get; set; }
    public DbSet<Faculty> Faculties { get; set; }
    public DbSet<Admin> Admins { get; set; }
    public DbSet<RefreshToken> RefreshTokens { get; set; }
    public DbSet<EmailOTP> EmailOTPs { get; set; }
    public DbSet<LoginLog> LoginLogs { get; set; }
    
    // Academic tables
    public DbSet<Department> Departments { get; set; }
    public DbSet<Course> Courses { get; set; }
    public DbSet<Enrollment> Enrollments { get; set; }
    public DbSet<Attendance> Attendances { get; set; }
    public DbSet<Grade> Grades { get; set; }
    public DbSet<Semester> Semesters { get; set; }
    
    // Library tables
    public DbSet<Book> Books { get; set; }
    public DbSet<Borrowing> Borrowings { get; set; }
    
    // Finance tables
    public DbSet<Fee> Fees { get; set; }
    public DbSet<Payment> Payments { get; set; }

    // Club tables
    public DbSet<Club> Clubs { get; set; }
    public DbSet<StudentClub> StudentClubs { get; set; }

    // System tables
    public DbSet<ActivityLog> ActivityLogs { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ---- Student ----
        modelBuilder.Entity<Student>(e =>
        {
            e.HasIndex(s => s.Email).IsUnique();
            e.HasIndex(s => s.StudentId).IsUnique();
            e.HasIndex(s => s.Username).IsUnique();
        });

        // ---- Faculty ----
        modelBuilder.Entity<Faculty>(e =>
        {
            e.HasIndex(f => f.Email).IsUnique();
            e.HasIndex(f => f.FacultyId).IsUnique();
        });

        // ---- Admin ----
        modelBuilder.Entity<Admin>(e =>
        {
            e.HasIndex(a => a.Email).IsUnique();
        });

        // ---- Club ----
        modelBuilder.Entity<Club>(e =>
        {
            e.HasIndex(c => c.Name).IsUnique();
        });

        // ---- StudentClub (many-to-many) ----
        modelBuilder.Entity<StudentClub>(e =>
        {
            e.HasIndex(sc => new { sc.StudentId, sc.ClubId }).IsUnique();

            e.HasOne(sc => sc.Student)
                .WithMany(s => s.StudentClubs)
                .HasForeignKey(sc => sc.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(sc => sc.Club)
                .WithMany(c => c.StudentClubs)
                .HasForeignKey(sc => sc.ClubId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ---- RefreshToken ----
        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.HasIndex(rt => rt.Token).IsUnique();
        });

        // ---- EmailOTP ----
        modelBuilder.Entity<EmailOTP>(e =>
        {
            e.HasIndex(o => new { o.Email, o.Purpose });
        });
    }
}
