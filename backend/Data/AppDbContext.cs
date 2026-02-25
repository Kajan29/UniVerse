using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // Authentication tables
    public DbSet<User> Users { get; set; }
    public DbSet<Admin> Admins { get; set; }
    public DbSet<RefreshToken> RefreshTokens { get; set; }
    public DbSet<EmailOTP> EmailOTPs { get; set; }
    public DbSet<LoginLog> LoginLogs { get; set; }

    // System tables
    public DbSet<ActivityLog> ActivityLogs { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ---- User ----
        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.HasIndex(u => u.Username).IsUnique();
        });

        // ---- Admin ----
        modelBuilder.Entity<Admin>(e =>
        {
            e.HasIndex(a => a.Email).IsUnique();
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

