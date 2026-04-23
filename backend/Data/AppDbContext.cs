using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Models.SportsBooking;
using UniVerse.Api.Models.SportsCity;
using UniVerse.Api.Models.SportsCouncil;
using UniVerse.Api.Models.SportsHub;
using UniVerse.Api.Models.TeamManagement;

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
    public DbSet<ClubMembership> ClubMemberships { get; set; }
    public DbSet<Club> Clubs { get; set; }
    public DbSet<EventFunction> EventFunctions { get; set; }
    public DbSet<EventActivity> EventActivities { get; set; }
    public DbSet<EventVolunteerOpportunity> EventVolunteerOpportunities { get; set; }
    public DbSet<EventVolunteerApplication> EventVolunteerApplications { get; set; }
    public DbSet<EventMemberRequest> EventMemberRequests { get; set; }
    public DbSet<EventRegistration> EventRegistrations { get; set; }
    public DbSet<ActivityParticipant> ActivityParticipants { get; set; }
    public DbSet<ActivityRequest> ActivityRequests { get; set; }
    public DbSet<VolunteerOpportunityRequirement> VolunteerOpportunityRequirements { get; set; }
    public DbSet<EventVolunteerService> EventVolunteerServices { get; set; }
    public DbSet<EventVolunteerServiceApplication> EventVolunteerServiceApplications { get; set; }
    public DbSet<StudyRoomLayout> StudyRoomLayouts { get; set; }
    public DbSet<StudySeatBooking> StudySeatBookings { get; set; }
    public DbSet<StudySeatBookingReport> StudySeatBookingReports { get; set; }
    public DbSet<SupportTicket> SupportTickets { get; set; }
    public DbSet<SupportTicketMessage> SupportTicketMessages { get; set; }
    public DbSet<MediaGalleryImage> MediaGalleryImages { get; set; }
    public DbSet<AiPosterDesign> AiPosterDesigns { get; set; }
    public DbSet<HeroLayout> HeroLayouts { get; set; }
    public DbSet<MediaMemberRequest> MediaMemberRequests { get; set; }

    // System tables
    public DbSet<ActivityLog> ActivityLogs { get; set; }
    public DbSet<SystemSettings> SystemSettings { get; set; }
    
    // Sports Booking tables
    public DbSet<Facility> Facilities { get; set; }
    public DbSet<Booking> Bookings { get; set; }
    
    // Sports City tables
    public DbSet<StudentMonthlyPoints> StudentMonthlyPoints { get; set; }
    public DbSet<StudentSportPoints> StudentSportPoints { get; set; }
    public DbSet<SportsBooking> SportsBookings { get; set; }
    public DbSet<Sport> Sports { get; set; }
    public DbSet<Team> Teams { get; set; }
    public DbSet<Player> Players { get; set; }
    public DbSet<SportMatch> SportMatches { get; set; }
    public DbSet<PlayerStat> PlayerStats { get; set; }
    public DbSet<BookingConnectedPlayer> BookingConnectedPlayers { get; set; }

    // Sports Council tables
    public DbSet<CouncilRoleEntity> CouncilRoles { get; set; }
    public DbSet<CouncilTask> CouncilTasks { get; set; }
    public DbSet<AttendanceRecord> AttendanceRecords { get; set; }
    public DbSet<PointsLogRecord> PointsLogs { get; set; }
    public DbSet<TeamMember> TeamMembers { get; set; }
    public DbSet<CouncilEvent> CouncilEvents { get; set; }
    public DbSet<EventParticipant> EventParticipants { get; set; }

    // Team Management tables
    public DbSet<TeamManagementTeam> TeamManagementTeams { get; set; }
    public DbSet<TeamManagementMembership> TeamManagementMemberships { get; set; }
    public DbSet<TeamMatch> TeamMatches { get; set; }
    public DbSet<TeamFacilityBooking> TeamFacilityBookings { get; set; }
    public DbSet<TeamAnnouncement> TeamAnnouncements { get; set; }
    public DbSet<TeamPoint> TeamPoints { get; set; }
    public DbSet<TeamNotification> TeamNotifications { get; set; }
    public DbSet<JoinRequest> JoinRequests { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Email).IsUnique();
            entity.HasIndex(e => e.Username).IsUnique();
            entity.Property(e => e.Email).IsRequired().HasMaxLength(100);
            entity.Property(e => e.PasswordHash).IsRequired();
            entity.Property(e => e.FirstName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.LastName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Username).IsRequired().HasMaxLength(50);
            entity.Property(e => e.PhoneNumber).HasMaxLength(20);
            entity.Property(e => e.Address).HasMaxLength(500);
            entity.Property(e => e.Role).HasMaxLength(30).HasDefaultValue("NormalStudent");
            entity.Property(e => e.ClubPosition).HasMaxLength(50).HasDefaultValue("None");
            entity.Property(e => e.Department).HasMaxLength(100);
            entity.Property(e => e.Gender).HasMaxLength(20);
            entity.Property(e => e.StudentId).HasMaxLength(50);
            entity.Property(e => e.Bio).HasMaxLength(1000);
            entity.Property(e => e.StudyAreaBookingRestrictionReason).HasMaxLength(500);
        });

        // Admin configuration
        modelBuilder.Entity<Admin>(entity =>
        {
            entity.ToTable("admins");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Email).IsUnique();
            entity.Property(e => e.Email).IsRequired().HasMaxLength(100);
            entity.Property(e => e.PasswordHash).IsRequired();
            entity.Property(e => e.FirstName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.LastName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Role).HasMaxLength(20).HasDefaultValue("admin");
            entity.Property(e => e.Department).HasMaxLength(100);
        });

        // RefreshToken configuration
        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.ToTable("refreshtokens");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Token).IsUnique();
            entity.Property(e => e.Token).IsRequired().HasMaxLength(500);
            entity.Property(e => e.JwtId).IsRequired().HasMaxLength(200);
            entity.Property(e => e.UserType).IsRequired().HasMaxLength(20);
            entity.Property(e => e.ReplacedByToken).HasMaxLength(500);
            entity.Property(e => e.RevokedByIp).HasMaxLength(50);
        });

        // EmailOTP configuration
        modelBuilder.Entity<EmailOTP>(entity =>
        {
            entity.ToTable("emailotps");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Email);
            entity.HasIndex(e => new { e.Email, e.Purpose });
            entity.Property(e => e.Email).IsRequired().HasMaxLength(100);
            entity.Property(e => e.OtpCode).IsRequired().HasMaxLength(6);
            entity.Property(e => e.Purpose).HasMaxLength(50);
        });

        // LoginLog configuration
        modelBuilder.Entity<LoginLog>(entity =>
        {
            entity.ToTable("loginlogs");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Email);
            entity.Property(e => e.Email).HasMaxLength(100);
            entity.Property(e => e.UserType).HasMaxLength(20);
            entity.Property(e => e.IpAddress).HasMaxLength(50);
            entity.Property(e => e.UserAgent).HasMaxLength(500);
            entity.Property(e => e.DeviceInfo).HasMaxLength(200);
        });

        // ActivityLog configuration
        modelBuilder.Entity<ActivityLog>(entity =>
        {
            entity.ToTable("activitylogs");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.EntityType);
            entity.Property(e => e.Action).IsRequired().HasMaxLength(100);
            entity.Property(e => e.EntityType).IsRequired().HasMaxLength(50);
            entity.Property(e => e.PerformedByUserType).HasMaxLength(20);
            entity.Property(e => e.Details).HasMaxLength(2000);
        });

        modelBuilder.Entity<MediaGalleryImage>(entity =>
        {
            entity.ToTable("mediagalleryimages");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Category);
            entity.HasIndex(e => e.CreatedAtUtc);

            entity.Property(e => e.Title).IsRequired().HasMaxLength(150);
            entity.Property(e => e.ImageUrl).IsRequired().HasMaxLength(1000);
            entity.Property(e => e.CloudinaryPublicId).IsRequired().HasMaxLength(255);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(50);
            entity.Property(e => e.TagsJson).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.UploadedByName).IsRequired().HasMaxLength(150);
            entity.Property(e => e.Format).HasMaxLength(20);
            entity.Property(e => e.IsApproved).HasDefaultValue(true);

            entity.HasOne(e => e.UploadedByUser)
                .WithMany()
                .HasForeignKey(e => e.UploadedByUserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.UploadedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.UploadedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ClubMembership configuration
        modelBuilder.Entity<ClubMembership>(entity =>
        {
            entity.ToTable("clubmemberships");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.ClubType }).IsUnique(); // One membership per club per user
            entity.Property(e => e.ClubType).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Position).IsRequired().HasMaxLength(30).HasDefaultValue("Member");
            entity.Property(e => e.IsActive).HasDefaultValue(true);
            
            // Relationship with User
            entity.HasOne(e => e.User)
                .WithMany(u => u.ClubMemberships)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            
            // Relationship with Club (optional for backward compatibility)
            entity.HasOne(e => e.Club)
                .WithMany(c => c.Memberships)
                .HasForeignKey(e => e.ClubId)
                .OnDelete(DeleteBehavior.SetNull);
        });
        
        // Club configuration
        modelBuilder.Entity<Club>(entity =>
        {
            entity.ToTable("clubs");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.ClubType).IsUnique();
            entity.Property(e => e.ClubType).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.IsActive).HasDefaultValue(true);
        });

        modelBuilder.Entity<EventFunction>(entity =>
        {
            entity.ToTable("eventfunctions");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Category);
            entity.HasIndex(e => e.EventDate);
            entity.HasIndex(e => e.Status);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(150);
            entity.Property(e => e.Description).HasMaxLength(1000);
            entity.Property(e => e.Venue).IsRequired().HasMaxLength(150);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30).HasDefaultValue(EventFunctionStatus.Planning);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(30).HasDefaultValue(EventCategory.Other);
            entity.Property(e => e.ImageUrl).HasMaxLength(500);
            entity.Property(e => e.CloudinaryPublicId).HasMaxLength(255);
            entity.Property(e => e.ThumbnailUrl).HasMaxLength(500);
            entity.Property(e => e.MaxAttendees).HasDefaultValue(0);
            entity.Property(e => e.RegistrationRequired).HasDefaultValue(false);
            entity.Property(e => e.IsFeatured).HasDefaultValue(false);
            entity.Property(e => e.IsPublic).HasDefaultValue(true);

            entity.HasOne(e => e.CreatedByUser)
                .WithMany()
                .HasForeignKey(e => e.CreatedByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasMany(e => e.Registrations)
                .WithOne(r => r.EventFunction)
                .HasForeignKey(r => r.EventFunctionId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<EventRegistration>(entity =>
        {
            entity.ToTable("eventregistrations");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.EventFunctionId, e.UserId }).IsUnique();
            entity.HasIndex(e => e.RegisteredAt);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30).HasDefaultValue(EventRegistrationStatus.Pending);
            entity.Property(e => e.Notes).HasMaxLength(500);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<EventActivity>(entity =>
        {
            entity.ToTable("eventactivities");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(80);
            entity.Property(e => e.Description).HasMaxLength(400);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30);
            entity.Property(e => e.ActivityType).IsRequired().HasMaxLength(20).HasDefaultValue("Group");
            entity.Property(e => e.MaxParticipants).HasDefaultValue(0);

            entity.HasOne(e => e.EventFunction)
                .WithMany(f => f.Activities)
                .HasForeignKey(e => e.EventFunctionId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ActivityParticipant>(entity =>
        {
            entity.ToTable("activityparticipants");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Notes).HasMaxLength(500);
            entity.HasIndex(e => new { e.EventActivityId, e.UserId }).IsUnique();

            entity.HasOne(e => e.EventActivity)
                .WithMany(a => a.Participants)
                .HasForeignKey(e => e.EventActivityId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<EventVolunteerOpportunity>(entity =>
        {
            entity.ToTable("eventvolunteeropportunities");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.RoleName).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Notes).HasMaxLength(300);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30);

            entity.HasOne(e => e.EventActivity)
                .WithMany(a => a.VolunteerOpportunities)
                .HasForeignKey(e => e.EventActivityId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<EventVolunteerApplication>(entity =>
        {
            entity.ToTable("eventvolunteerapplications");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.EventVolunteerOpportunityId, e.UserId }).IsUnique();
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30).HasDefaultValue(EventVolunteerApplicationStatus.Pending);
            entity.Property(e => e.Notes).HasMaxLength(500);

            entity.HasOne(e => e.EventVolunteerOpportunity)
                .WithMany(v => v.Applications)
                .HasForeignKey(e => e.EventVolunteerOpportunityId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.ReviewedByUser)
                .WithMany()
                .HasForeignKey(e => e.ReviewedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<EventMemberRequest>(entity =>
        {
            entity.ToTable("eventmemberrequests");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.RequestedPosition).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Reason).HasMaxLength(400);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30);
            entity.HasIndex(e => new { e.UserId, e.Status });

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.RequestedByUser)
                .WithMany()
                .HasForeignKey(e => e.RequestedByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.ReviewedByUser)
                .WithMany()
                .HasForeignKey(e => e.ReviewedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<MediaMemberRequest>(entity =>
        {
            entity.ToTable("mediamemberrequests");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.RequestedPosition).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Reason).HasMaxLength(400);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(30);
            entity.HasIndex(e => new { e.UserId, e.Status });

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.RequestedByUser)
                .WithMany()
                .HasForeignKey(e => e.RequestedByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.ReviewedByUser)
                .WithMany()
                .HasForeignKey(e => e.ReviewedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StudyRoomLayout>(entity =>
        {
            entity.ToTable("StudyRoomLayouts");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Shape).IsRequired().HasMaxLength(40);
            entity.Property(e => e.Color).IsRequired().HasMaxLength(20);
            entity.Property(e => e.EntranceSide).IsRequired().HasMaxLength(20).HasDefaultValue("bottom");
            entity.Property(e => e.LayoutJson).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.TableCount).HasDefaultValue(0);
            entity.Property(e => e.ChairCount).HasDefaultValue(0);
            entity.Property(e => e.PlugTableCount).HasDefaultValue(0);
            entity.Property(e => e.AvailableFromMinutes).HasDefaultValue(540);
            entity.Property(e => e.AvailableToMinutes).HasDefaultValue(1020);
            entity.Property(e => e.IsActive).HasDefaultValue(true);

            entity.HasOne(e => e.CreatedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.CreatedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<StudySeatBooking>(entity =>
        {
            entity.ToTable("StudySeatBookings");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.ChairId).IsRequired().HasMaxLength(80);
            entity.Property(e => e.ChairLabel).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20).HasDefaultValue(StudySeatBookingStatus.Confirmed);
            entity.HasIndex(e => new { e.StudyRoomLayoutId, e.ChairId, e.StartTimeUtc, e.EndTimeUtc });
            entity.HasIndex(e => new { e.BookedByUserId, e.StartTimeUtc });

            entity.HasOne(e => e.StudyRoomLayout)
                .WithMany()
                .HasForeignKey(e => e.StudyRoomLayoutId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.BookedByUser)
                .WithMany()
                .HasForeignKey(e => e.BookedByUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(e => e.Reports)
                .WithOne(e => e.Booking)
                .HasForeignKey(e => e.BookingId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<StudySeatBookingReport>(entity =>
        {
            entity.ToTable("StudySeatBookingReports");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Reason).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Details).HasMaxLength(500);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20).HasDefaultValue(StudySeatBookingReportStatus.Pending);
            entity.Property(e => e.AdminAction).HasMaxLength(30);
            entity.Property(e => e.AdminNotes).HasMaxLength(500);
            entity.HasIndex(e => new { e.BookingId, e.Status });
            entity.HasIndex(e => new { e.ReportedByUserId, e.CreatedAtUtc });

            entity.HasOne(e => e.Booking)
                .WithMany(e => e.Reports)
                .HasForeignKey(e => e.BookingId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.ReportedByUser)
                .WithMany()
                .HasForeignKey(e => e.ReportedByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne<Admin>()
                .WithMany()
                .HasForeignKey(e => e.ReviewedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<SupportTicket>(entity =>
        {
            entity.ToTable("SupportTickets");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.TicketCode).IsUnique();
            entity.HasIndex(e => new { e.Status, e.Priority, e.CreatedAtUtc });
            entity.HasIndex(e => new { e.UserId, e.CreatedAtUtc });
            entity.HasIndex(e => e.ParentTicketId);
            entity.HasIndex(e => e.SlaDueAtUtc);
            entity.HasIndex(e => e.IsEscalated);
            entity.Property(e => e.TicketCode).IsRequired().HasMaxLength(30);
            entity.Property(e => e.RequesterName).IsRequired().HasMaxLength(120);
            entity.Property(e => e.RequesterEmail).IsRequired().HasMaxLength(120);
            entity.Property(e => e.RequesterPhoneNumber).HasMaxLength(20);
            entity.Property(e => e.Subject).IsRequired().HasMaxLength(160);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(40);
            entity.Property(e => e.Priority).IsRequired().HasMaxLength(20);
            entity.Property(e => e.Description).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.AttachmentImageUrl).HasMaxLength(1000);
            entity.Property(e => e.AttachmentImagePublicId).HasMaxLength(255);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20).HasDefaultValue(SupportTicketStatuses.Open);
            entity.Property(e => e.Source).IsRequired().HasMaxLength(40).HasDefaultValue("contact-page");
            entity.Property(e => e.TriageReason).HasMaxLength(200);
            entity.Property(e => e.TagsCsv).HasMaxLength(400);
            entity.Property(e => e.AdminResponse).HasMaxLength(2000);
            entity.Property(e => e.ResolutionSummary).HasMaxLength(2000);
            entity.Property(e => e.FollowUpReason).HasMaxLength(1200);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.ParentTicket)
                .WithMany(e => e.FollowUpTickets)
                .HasForeignKey(e => e.ParentTicketId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.AssignedAdmin)
                .WithMany()
                .HasForeignKey(e => e.AssignedAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.UpdatedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.UpdatedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(e => e.Messages)
                .WithOne(e => e.Ticket)
                .HasForeignKey(e => e.TicketId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SupportTicketMessage>(entity =>
        {
            entity.ToTable("SupportTicketMessages");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.TicketId, e.CreatedAtUtc });
            entity.Property(e => e.SenderType).IsRequired().HasMaxLength(20);
            entity.Property(e => e.SenderName).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Message).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.AttachmentImageUrl).HasMaxLength(1000);
            entity.Property(e => e.AttachmentImagePublicId).HasMaxLength(255);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.Admin)
                .WithMany()
                .HasForeignKey(e => e.AdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // HeroLayout configuration
        modelBuilder.Entity<HeroLayout>(entity =>
        {
            entity.ToTable("HeroLayouts");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.IsPublished);
            entity.HasIndex(e => new { e.IsDeleted, e.UpdatedAtUtc });
            entity.HasIndex(e => e.ApprovalStatus);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
            entity.Property(e => e.LayoutJson).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.IsPublished).HasDefaultValue(false);
            entity.Property(e => e.IsDeleted).HasDefaultValue(false);
            entity.Property(e => e.ApprovalStatus)
                .IsRequired()
                .HasMaxLength(30)
                .HasDefaultValue(HeroApprovalStatuses.Draft);
            entity.Property(e => e.ReviewNotes).HasMaxLength(1000);
            entity.Property(e => e.ThumbnailUrl).HasMaxLength(1000);
            entity.Property(e => e.Version).HasDefaultValue(1);

            entity.HasOne(e => e.CreatedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.CreatedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.CreatedByUser)
                .WithMany()
                .HasForeignKey(e => e.CreatedByUserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.UpdatedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.UpdatedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.UpdatedByUser)
                .WithMany()
                .HasForeignKey(e => e.UpdatedByUserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.ReviewedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.ReviewedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // AI Poster Design configuration
        modelBuilder.Entity<AiPosterDesign>(entity =>
        {
            entity.ToTable("AiPosterDesigns");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.CreatedAtUtc);
            entity.Property(e => e.DesignJson).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.Prompt).IsRequired().HasMaxLength(500);
            entity.Property(e => e.Template).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Style).IsRequired().HasMaxLength(50);
            entity.Property(e => e.ImageUrl).HasMaxLength(1000);

            entity.HasOne(e => e.CreatedByUser)
                .WithMany()
                .HasForeignKey(e => e.CreatedByUserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.CreatedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.CreatedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.Property(e => e.IsPublished).HasDefaultValue(false);
            entity.Property(e => e.SlotIndex);
            entity.Property(e => e.ConnectPage).HasMaxLength(50);
            entity.HasIndex(e => e.IsPublished);
            entity.HasIndex(e => e.SlotIndex);
        });

        // Facility configuration
        modelBuilder.Entity<Facility>(entity =>
        {
            entity.ToTable("facilities");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
            entity.Property(e => e.SportType).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Location).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Description).HasMaxLength(1000);
            entity.Property(e => e.Rules).HasMaxLength(2000);
            entity.Property(e => e.PricePerHour).HasPrecision(10, 2);
        });

        // Booking configuration
        modelBuilder.Entity<Booking>(entity =>
        {
            entity.ToTable("bookings");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.StudentId, e.BookingDate });
            entity.HasIndex(e => new { e.FacilityId, e.BookingDate, e.Status });
            entity.Property(e => e.Purpose).HasMaxLength(500);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20);
            entity.Property(e => e.CancellationReason).HasMaxLength(500);
            entity.Property(e => e.TotalAmount).HasPrecision(10, 2);

            entity.HasOne(e => e.Facility)
                .WithMany(f => f.Bookings)
                .HasForeignKey(e => e.FacilityId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Student)
                .WithMany()
                .HasForeignKey(e => e.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.ApprovedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.ApprovedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // StudentMonthlyPoints configuration
        modelBuilder.Entity<Sport>(entity =>
        {
            entity.ToTable("sports");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.CreatedAt).IsRequired();
        });

        modelBuilder.Entity<Team>(entity =>
        {
            entity.ToTable("teams");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
            entity.HasOne(e => e.Sport)
                .WithMany()
                .HasForeignKey(e => e.SportId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Player>(entity =>
        {
            entity.ToTable("players");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.FullName).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Role).IsRequired().HasMaxLength(50);
            entity.HasOne(e => e.Team)
                .WithMany(t => t.Players)
                .HasForeignKey(e => e.TeamId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SportMatch>(entity =>
        {
            entity.ToTable("sportmatches");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.TeamAScore).IsRequired().HasMaxLength(50);
            entity.Property(e => e.TeamBScore).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Venue).HasMaxLength(160);
            entity.HasIndex(e => new { e.SportId, e.MatchDate });

            entity.HasOne(e => e.Sport)
                .WithMany()
                .HasForeignKey(e => e.SportId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.TeamA)
                .WithMany()
                .HasForeignKey(e => e.TeamAId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.TeamB)
                .WithMany()
                .HasForeignKey(e => e.TeamBId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.WinnerTeam)
                .WithMany()
                .HasForeignKey(e => e.WinnerTeamId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<PlayerStat>(entity =>
        {
            entity.ToTable("playerstats");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.StatType).IsRequired().HasMaxLength(80);
            entity.Property(e => e.Value).HasPrecision(12, 2);
            entity.HasIndex(e => new { e.MatchId, e.PlayerId, e.StatType }).IsUnique();

            entity.HasOne(e => e.Match)
                .WithMany()
                .HasForeignKey(e => e.MatchId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Player)
                .WithMany()
                .HasForeignKey(e => e.PlayerId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // StudentMonthlyPoints configuration
        modelBuilder.Entity<StudentMonthlyPoints>(entity =>
        {
            entity.ToTable("studentmonthlypoints");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.StudentId, e.Year, e.Month }).IsUnique();
            entity.Property(e => e.TotalPoints).HasDefaultValue(10);
            entity.Property(e => e.PointsUsed).HasDefaultValue(0);

            entity.HasOne(e => e.Student)
                .WithMany()
                .HasForeignKey(e => e.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // StudentSportPoints configuration (sport-specific points)
        modelBuilder.Entity<StudentSportPoints>(entity =>
        {
            entity.ToTable("studentsportpoints");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.StudentId, e.SportType, e.Year, e.Month }).IsUnique();
            entity.Property(e => e.MonthlyPoints).HasDefaultValue(10);
            entity.Property(e => e.UsedPoints).HasDefaultValue(0);
            entity.Property(e => e.SportType).IsRequired().HasMaxLength(50);

            entity.HasOne(e => e.Student)
                .WithMany()
                .HasForeignKey(e => e.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // SportsBooking configuration
        modelBuilder.Entity<SportsBooking>(entity =>
        {
            entity.ToTable("sportsbookings");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.StudentId, e.BookingDate });
            entity.HasIndex(e => new { e.FacilityId, e.BookingDate, e.StartTime });
            entity.Property(e => e.StartTime).IsRequired().HasMaxLength(5);
            entity.Property(e => e.EndTime).IsRequired().HasMaxLength(5);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20).HasDefaultValue("Pending");
            entity.Property(e => e.RejectionReason).HasMaxLength(500);

            entity.HasOne(e => e.Student)
                .WithMany()
                .HasForeignKey(e => e.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Facility)
                .WithMany()
                .HasForeignKey(e => e.FacilityId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.ApprovedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.ApprovedBy)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.RejectedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.RejectedBy)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // BookingConnectedPlayer configuration
        modelBuilder.Entity<BookingConnectedPlayer>(entity =>
        {
            entity.ToTable("bookingconnectedplayers");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.BookingId, e.PlayerId }).IsUnique();
            entity.Property(e => e.InviteStatus).IsRequired().HasMaxLength(20).HasDefaultValue("Pending");

            entity.HasOne(e => e.Booking)
                .WithMany(b => b.ConnectedPlayers)
                .HasForeignKey(e => e.BookingId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Player)
                .WithMany()
                .HasForeignKey(e => e.PlayerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<CouncilRoleEntity>(entity =>
        {
            entity.ToTable("roles");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.RoleName).IsUnique();
            entity.Property(e => e.RoleName).IsRequired().HasMaxLength(100);
        });

        modelBuilder.Entity<CouncilTask>(entity =>
        {
            entity.ToTable("tasks");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Title).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Description).HasMaxLength(2000);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(50);
            entity.HasIndex(e => new { e.AssignedTo, e.Status });
        });

        modelBuilder.Entity<AttendanceRecord>(entity =>
        {
            entity.ToTable("attendance");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20);
            entity.HasIndex(e => new { e.UserId, e.Date }).IsUnique();
        });

        modelBuilder.Entity<PointsLogRecord>(entity =>
        {
            entity.ToTable("pointslog");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Reason).IsRequired().HasMaxLength(500);
            entity.HasIndex(e => new { e.UserId, e.CreatedAt });
        });

        modelBuilder.Entity<TeamMember>(entity =>
        {
            entity.ToTable("teammembers");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.TeamId, e.UserId }).IsUnique();
        });

        modelBuilder.Entity<CouncilEvent>(entity =>
        {
            entity.ToTable("events");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Location).IsRequired().HasMaxLength(250);
        });

        modelBuilder.Entity<EventParticipant>(entity =>
        {
            entity.ToTable("eventparticipants");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.EventId, e.UserId }).IsUnique();
        });

        modelBuilder.Entity<TeamManagementTeam>(entity =>
        {
            entity.ToTable("tm_teams");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(120);
            entity.Property(e => e.SportType).IsRequired().HasMaxLength(80);
            entity.HasIndex(e => new { e.Name, e.SportType }).IsUnique();
        });

        modelBuilder.Entity<TeamManagementMembership>(entity =>
        {
            entity.ToTable("tm_team_memberships");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Role).IsRequired().HasMaxLength(20);
            entity.HasIndex(e => new { e.TeamId, e.UserId }).IsUnique();
            entity.HasIndex(e => new { e.UserId, e.IsActive });
        });

        modelBuilder.Entity<TeamMatch>(entity =>
        {
            entity.ToTable("tm_matches");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.SportType).IsRequired().HasMaxLength(80);
            entity.Property(e => e.MatchTitle).IsRequired().HasMaxLength(140);
            entity.Property(e => e.Purpose).IsRequired().HasMaxLength(300);
            entity.Property(e => e.Opponent).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Notes).HasMaxLength(1000);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(40);
            entity.HasIndex(e => new { e.TeamId, e.MatchDate });
        });

        modelBuilder.Entity<TeamFacilityBooking>(entity =>
        {
            entity.ToTable("tm_bookings");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.SportType).HasMaxLength(80);
            entity.Property(e => e.Role).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20);
            entity.Property(e => e.RejectionReason).HasMaxLength(1000);
            entity.HasIndex(e => new { e.FacilityId, e.Date, e.StartTime, e.EndTime });
        });

        modelBuilder.Entity<TeamAnnouncement>(entity =>
        {
            entity.ToTable("tm_announcements");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Message).IsRequired().HasMaxLength(1200);
            entity.HasIndex(e => new { e.TeamId, e.CreatedAt });
        });

        modelBuilder.Entity<TeamPoint>(entity =>
        {
            entity.ToTable("tm_points");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.TeamId, e.UserId }).IsUnique();
        });

        modelBuilder.Entity<TeamNotification>(entity =>
        {
            entity.ToTable("tm_notifications");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Message).IsRequired().HasMaxLength(600);
            entity.HasIndex(e => new { e.UserId, e.IsRead, e.CreatedAt });
        });

        modelBuilder.Entity<JoinRequest>(entity =>
        {
            entity.ToTable("tm_join_requests");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.StudentName).IsRequired().HasMaxLength(120);
            entity.Property(e => e.StudentNumber).IsRequired().HasMaxLength(50);
            entity.Property(e => e.AdditionalInfo).HasMaxLength(1000);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20);
            entity.HasIndex(e => new { e.TeamId, e.StudentId, e.Status });
            entity.HasIndex(e => new { e.StudentId, e.CreatedAt });
        });

        modelBuilder.Entity<SupportTicket>(entity =>
        {
            entity.ToTable("SupportTickets");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.TicketCode).IsUnique();
            entity.HasIndex(e => new { e.Status, e.Priority, e.CreatedAtUtc });
            entity.HasIndex(e => new { e.UserId, e.CreatedAtUtc });
            entity.HasIndex(e => e.ParentTicketId);
            entity.HasIndex(e => e.SlaDueAtUtc);
            entity.HasIndex(e => e.IsEscalated);
            entity.Property(e => e.TicketCode).IsRequired().HasMaxLength(30);
            entity.Property(e => e.RequesterName).IsRequired().HasMaxLength(120);
            entity.Property(e => e.RequesterEmail).IsRequired().HasMaxLength(120);
            entity.Property(e => e.RequesterPhoneNumber).HasMaxLength(20);
            entity.Property(e => e.Subject).IsRequired().HasMaxLength(160);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(40);
            entity.Property(e => e.Priority).IsRequired().HasMaxLength(20);
            entity.Property(e => e.Description).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.AttachmentImageUrl).HasMaxLength(1000);
            entity.Property(e => e.AttachmentImagePublicId).HasMaxLength(255);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(20).HasDefaultValue(SupportTicketStatuses.Open);
            entity.Property(e => e.Source).IsRequired().HasMaxLength(40).HasDefaultValue("contact-page");
            entity.Property(e => e.TriageReason).HasMaxLength(200);
            entity.Property(e => e.TagsCsv).HasMaxLength(400);
            entity.Property(e => e.AdminResponse).HasMaxLength(2000);
            entity.Property(e => e.ResolutionSummary).HasMaxLength(2000);
            entity.Property(e => e.FollowUpReason).HasMaxLength(1200);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.ParentTicket)
                .WithMany(e => e.FollowUpTickets)
                .HasForeignKey(e => e.ParentTicketId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.AssignedAdmin)
                .WithMany()
                .HasForeignKey(e => e.AssignedAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.UpdatedByAdmin)
                .WithMany()
                .HasForeignKey(e => e.UpdatedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(e => e.Messages)
                .WithOne(e => e.Ticket)
                .HasForeignKey(e => e.TicketId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SupportTicketMessage>(entity =>
        {
            entity.ToTable("SupportTicketMessages");
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.TicketId, e.CreatedAtUtc });
            entity.Property(e => e.SenderType).IsRequired().HasMaxLength(20);
            entity.Property(e => e.SenderName).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Message).IsRequired().HasColumnType("longtext");
            entity.Property(e => e.AttachmentImageUrl).HasMaxLength(1000);
            entity.Property(e => e.AttachmentImagePublicId).HasMaxLength(255);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.Admin)
                .WithMany()
                .HasForeignKey(e => e.AdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}

