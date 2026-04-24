import { useState, useEffect } from "react";
import {
  Settings,
  Bell,
  Shield,
  Palette,
  Database,
  ImageIcon,
  Mail,
  Lock,
  Save,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { adminSettingsService, SystemSettings, UpdateSystemSettings } from "../../../services/adminSettingsService";
import { Skeleton } from "../../ui/skeleton";
import { toast } from "sonner";

interface SettingSection {
  id: string;
  title: string;
  icon: React.ElementType;
}

const settingSections: SettingSection[] = [
  { id: "general", title: "General", icon: Settings },
  { id: "notifications", title: "Notifications", icon: Bell },
  { id: "security", title: "Security", icon: Shield },
  { id: "appearance", title: "Appearance", icon: Palette },
  { id: "system", title: "System", icon: Database },
];

export const SettingsPage = () => {
  const [activeSection, setActiveSection] = useState("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SystemSettings>({
    // General
    siteName: "UniVerse",
    siteDescription: "University Management System",
    contactEmail: "admin@universe.edu",
    timezone: "UTC",
    language: "en",
    // Notifications
    emailNotifications: true,
    pushNotifications: true,
    weeklyReports: true,
    securityAlerts: true,
    // Security
    twoFactorAuth: false,
    sessionTimeout: "30",
    passwordExpiry: "90",
    // Appearance
    theme: "dark",
    compactMode: false,
    animationsEnabled: true,
    // System
    maintenanceMode: false,
    debugMode: false,
    cacheEnabled: true,
    useDefaultHeroImage: false,
    defaultHeroImageUrl: "/images/hero-campus.jpg",
  });

  const [unsavedChanges, setUnsavedChanges] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await adminSettingsService.getSettings();
      setSettings(data);
    } catch (error) {
      console.error("Failed to load settings:", error);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key: keyof SystemSettings, value: string | boolean) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setUnsavedChanges(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await adminSettingsService.updateSettings(settings as UpdateSystemSettings);
      setUnsavedChanges(false);
      toast.success("Settings saved successfully!");
    } catch (error: any) {
      console.error("Failed to save settings:", error);
      toast.error(error.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("Are you sure you want to reset all settings to defaults?")) {
      return;
    }
    try {
      setSaving(true);
      await adminSettingsService.resetSettings();
      await loadSettings();
      setUnsavedChanges(false);
      toast.success("Settings reset to defaults!");
    } catch (error: any) {
      console.error("Failed to reset settings:", error);
      toast.error(error.response?.data?.message || "Failed to reset settings");
    } finally {
      setSaving(false);
    }
  };

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Site Name</label>
        <input
          type="text"
          value={settings.siteName}
          onChange={(e) => handleChange("siteName", e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Site Description</label>
        <textarea
          value={settings.siteDescription}
          onChange={(e) => handleChange("siteDescription", e.target.value)}
          rows={3}
          className="w-full px-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Contact Email</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="email"
            value={settings.contactEmail}
            onChange={(e) => handleChange("contactEmail", e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Timezone</label>
          <select
            value={settings.timezone}
            onChange={(e) => handleChange("timezone", e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="UTC">UTC</option>
            <option value="EST">Eastern Time</option>
            <option value="PST">Pacific Time</option>
            <option value="GMT">GMT</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Language</label>
          <select
            value={settings.language}
            onChange={(e) => handleChange("language", e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-4">
      {([
        { key: "emailNotifications" as const, label: "Email Notifications", desc: "Receive notifications via email" },
        { key: "pushNotifications" as const, label: "Push Notifications", desc: "Receive browser push notifications" },
        { key: "weeklyReports" as const, label: "Weekly Reports", desc: "Get weekly summary reports" },
        { key: "securityAlerts" as const, label: "Security Alerts", desc: "Receive alerts about security events" },
      ]).map((item) => (
        <div key={item.key} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border">
          <div>
            <h4 className="text-sm font-medium text-foreground">{item.label}</h4>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </div>
          <button
            onClick={() => handleChange(item.key, !settings[item.key])}
            className={cn(
              "w-12 h-6 rounded-full transition-colors duration-200 relative",
              settings[item.key] ? "bg-primary" : "bg-muted-foreground/30"
            )}
          >
            <span
              className={cn(
                "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200",
                settings[item.key] ? "translate-x-7" : "translate-x-1"
              )}
            />
          </button>
        </div>
      ))}
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h4 className="text-sm font-medium text-foreground">Two-Factor Authentication</h4>
            <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
          </div>
        </div>
        <button
          onClick={() => handleChange("twoFactorAuth", !settings.twoFactorAuth)}
          className={cn(
            "w-12 h-6 rounded-full transition-colors duration-200 relative",
            settings.twoFactorAuth ? "bg-primary" : "bg-muted-foreground/30"
          )}
        >
          <span
            className={cn(
              "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200",
              settings.twoFactorAuth ? "translate-x-7" : "translate-x-1"
            )}
          />
        </button>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Session Timeout (minutes)</label>
        <select
          value={settings.sessionTimeout}
          onChange={(e) => handleChange("sessionTimeout", e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="15">15 minutes</option>
          <option value="30">30 minutes</option>
          <option value="60">1 hour</option>
          <option value="120">2 hours</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Password Expiry (days)</label>
        <select
          value={settings.passwordExpiry}
          onChange={(e) => handleChange("passwordExpiry", e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-muted border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="30">30 days</option>
          <option value="60">60 days</option>
          <option value="90">90 days</option>
          <option value="never">Never</option>
        </select>
      </div>
    </div>
  );

  const renderAppearanceSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">Theme</label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: "light", label: "Light", color: "bg-white" },
            { value: "dark", label: "Dark", color: "bg-gray-900" },
            { value: "system", label: "System", color: "bg-gradient-to-r from-white to-gray-900" },
          ].map((theme) => (
            <button
              key={theme.value}
              onClick={() => handleChange("theme", theme.value)}
              className={cn(
                "p-4 rounded-lg border-2 transition-all",
                settings.theme === theme.value ? "border-primary" : "border-border hover:border-primary/50"
              )}
            >
              <div className={cn("w-full h-12 rounded-md mb-2", theme.color)} />
              <span className="text-sm font-medium text-foreground">{theme.label}</span>
            </button>
          ))}
        </div>
      </div>
      {([
        { key: "compactMode" as const, label: "Compact Mode", desc: "Use smaller spacing and fonts" },
        { key: "animationsEnabled" as const, label: "Animations", desc: "Enable UI animations" },
      ]).map((item) => (
        <div key={item.key} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border">
          <div>
            <h4 className="text-sm font-medium text-foreground">{item.label}</h4>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </div>
          <button
            onClick={() => handleChange(item.key, !settings[item.key])}
            className={cn(
              "w-12 h-6 rounded-full transition-colors duration-200 relative",
              settings[item.key] ? "bg-primary" : "bg-muted-foreground/30"
            )}
          >
            <span
              className={cn(
                "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200",
                settings[item.key] ? "translate-x-7" : "translate-x-1"
              )}
            />
          </button>
        </div>
      ))}
    </div>
  );

  const renderSystemSettings = () => (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 via-background to-orange-500/5 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Hero Display Management</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Control whether the homepage shows the admin default hero image or the latest approved Media Club hero customization.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-card/70 px-4 py-4">
              <div>
                <h4 className="text-sm font-medium text-foreground">Use Default Hero Image</h4>
                <p className="text-xs text-muted-foreground">
                  Enable this to always show the admin default hero. Disable it to show the approved Media Club hero on the main page.
                </p>
              </div>
              <button
                onClick={() => handleChange("useDefaultHeroImage", !settings.useDefaultHeroImage)}
                className={cn(
                  "relative h-6 w-12 rounded-full transition-colors duration-200",
                  settings.useDefaultHeroImage ? "bg-primary" : "bg-muted-foreground/30"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 h-4 w-4 rounded-full bg-white transition-transform duration-200",
                    settings.useDefaultHeroImage ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Default Hero Image URL</label>
              <input
                type="text"
                value={settings.defaultHeroImageUrl}
                onChange={(e) => handleChange("defaultHeroImageUrl", e.target.value)}
                placeholder="/images/hero-campus.jpg"
                className="w-full rounded-lg border border-border bg-muted px-4 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                This image is used when the default hero option is enabled, and also as the fallback if there is no approved custom hero yet.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-card/70 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Homepage Mode</p>
                <p className="mt-2 text-sm font-medium text-foreground">
                  {settings.useDefaultHeroImage ? "Default admin hero is active" : "Approved Media Club hero is active"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card/70 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Approval Flow</p>
                <p className="mt-2 text-sm font-medium text-foreground">
                  Media Club submits, admin previews, then approves or rejects before publishing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {([
        { key: "maintenanceMode" as const, label: "Maintenance Mode", desc: "Put the site in maintenance mode", danger: true },
        { key: "debugMode" as const, label: "Debug Mode", desc: "Enable debug logging", danger: true },
        { key: "cacheEnabled" as const, label: "Cache Enabled", desc: "Enable system caching for performance", danger: false },
      ]).map((item) => (
        <div key={item.key} className={cn(
          "flex items-center justify-between p-4 rounded-lg border",
          item.danger ? "bg-red-500/5 border-red-500/20" : "bg-muted/50 border-border"
        )}>
          <div>
            <h4 className={cn("text-sm font-medium", item.danger ? "text-red-400" : "text-foreground")}>{item.label}</h4>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </div>
          <button
            onClick={() => handleChange(item.key, !settings[item.key])}
            className={cn(
              "w-12 h-6 rounded-full transition-colors duration-200 relative",
              settings[item.key] 
                ? item.danger ? "bg-red-500" : "bg-primary" 
                : "bg-muted-foreground/30"
            )}
          >
            <span
              className={cn(
                "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200",
                settings[item.key] ? "translate-x-7" : "translate-x-1"
              )}
            />
          </button>
        </div>
      ))}
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "general":
        return renderGeneralSettings();
      case "notifications":
        return renderNotificationSettings();
      case "security":
        return renderSecuritySettings();
      case "appearance":
        return renderAppearanceSettings();
      case "system":
        return renderSystemSettings();
      default:
        return renderGeneralSettings();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your application settings and preferences</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RotateCcw className={cn("w-4 h-4", saving && "animate-spin")} />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!unsavedChanges || saving}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all",
              unsavedChanges && !saving
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            )}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar nav skeleton */}
          <div className="lg:col-span-1 space-y-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </div>
          {/* Settings content skeleton */}
          <div className="lg:col-span-3">
            <div className="bg-card border border-border rounded-xl p-6 space-y-6">
              <Skeleton className="h-6 w-48" />
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-10 w-full rounded-lg" />
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full rounded-lg" />
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Main Content */
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <nav className="space-y-1">
              {settingSections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                      activeSection === section.id
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {section.title}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Settings Content */}
          <div className="lg:col-span-3">
            <div className="bg-card border border-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-6">
                {settingSections.find((s) => s.id === activeSection)?.title} Settings
              </h2>
              {renderContent()}
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Warning */}
      {unsavedChanges && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-card border border-border rounded-xl shadow-lg px-6 py-3 flex items-center gap-4">
          <span className="text-sm text-foreground">You have unsaved changes</span>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-1.5 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 className="w-3 h-3 animate-spin" />}
            Save Now
          </button>
        </div>
      )}
    </div>
  );
};
