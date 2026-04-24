using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

public class SystemSettingsDto
{
    // General Settings
    public string SiteName { get; set; } = "UniVerse";
    public string SiteDescription { get; set; } = "University Management System";
    public string ContactEmail { get; set; } = "admin@universe.edu";
    public string Timezone { get; set; } = "UTC";
    public string Language { get; set; } = "en";
    
    // Notification Settings
    public bool EmailNotifications { get; set; } = true;
    public bool PushNotifications { get; set; } = true;
    public bool WeeklyReports { get; set; } = true;
    public bool SecurityAlerts { get; set; } = true;
    
    // Security Settings
    public bool TwoFactorAuth { get; set; } = false;
    public string SessionTimeout { get; set; } = "30";
    public string PasswordExpiry { get; set; } = "90";
    
    // Appearance Settings
    public string Theme { get; set; } = "dark";
    public bool CompactMode { get; set; } = false;
    public bool AnimationsEnabled { get; set; } = true;
    
    // System Settings
    public bool MaintenanceMode { get; set; } = false;
    public bool DebugMode { get; set; } = false;
    public bool CacheEnabled { get; set; } = true;
    public bool UseDefaultHeroImage { get; set; } = false;
    public string DefaultHeroImageUrl { get; set; } = "/images/hero-campus.jpg";
}

public class UpdateSystemSettingsDto
{
    // General Settings
    public string? SiteName { get; set; }
    public string? SiteDescription { get; set; }
    
    [EmailAddress]
    public string? ContactEmail { get; set; }
    public string? Timezone { get; set; }
    public string? Language { get; set; }
    
    // Notification Settings
    public bool? EmailNotifications { get; set; }
    public bool? PushNotifications { get; set; }
    public bool? WeeklyReports { get; set; }
    public bool? SecurityAlerts { get; set; }
    
    // Security Settings
    public bool? TwoFactorAuth { get; set; }
    public string? SessionTimeout { get; set; }
    public string? PasswordExpiry { get; set; }
    
    // Appearance Settings
    public string? Theme { get; set; }
    public bool? CompactMode { get; set; }
    public bool? AnimationsEnabled { get; set; }
    
    // System Settings
    public bool? MaintenanceMode { get; set; }
    public bool? DebugMode { get; set; }
    public bool? CacheEnabled { get; set; }
    public bool? UseDefaultHeroImage { get; set; }
    public string? DefaultHeroImageUrl { get; set; }
}

public class SettingItemDto
{
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string Category { get; set; } = "general";
}
