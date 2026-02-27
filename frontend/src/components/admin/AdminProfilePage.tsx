import { useState } from "react";
import { 
  User, Mail, Building, Shield, Lock, Eye, EyeOff, 
  Camera, Save, Check, AlertCircle, Loader2, Key
} from "lucide-react";
import { cn } from "../../utils/cn";
import { useAuth } from "../../context/AuthContext";

interface ProfileFormData {
  firstName: string;
  lastName: string;
  email: string;
  department: string;
}

interface PasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const API_BASE = "/api/admin";

export const AdminProfilePage = () => {
  const { user, updateUser } = useAuth();
  
  // Profile state
  const [profile, setProfile] = useState<ProfileFormData>({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    department: user?.department || "Administration",
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  // Password state
  const [passwords, setPasswords] = useState<PasswordFormData>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const userInitials = profile.firstName && profile.lastName 
    ? `${profile.firstName[0]}${profile.lastName[0]}`.toUpperCase()
    : "AD";

  const handleProfileChange = (field: keyof ProfileFormData, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
    setProfileError("");
    setProfileSuccess("");
  };

  const handlePasswordChange = (field: keyof PasswordFormData, value: string) => {
    setPasswords(prev => ({ ...prev, [field]: value }));
    setPasswordError("");
    setPasswordSuccess("");
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileError("");
    setProfileSuccess("");

    try {
      const token = localStorage.getItem("accessToken");
      const response = await fetch(`${API_BASE}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      });

      if (response.ok) {
        await response.json();
        if (updateUser && user) {
          updateUser({ ...user, ...profile });
        }
        setProfileSuccess("Profile updated successfully!");
      } else {
        const error = await response.json();
        setProfileError(error.message || "Failed to update profile");
      }
    } catch (err) {
      setProfileError("Network error. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordLoading(true);
    setPasswordError("");
    setPasswordSuccess("");

    // Validation
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("New passwords do not match");
      setPasswordLoading(false);
      return;
    }

    if (passwords.newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      setPasswordLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      const response = await fetch(`${API_BASE}/profile/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });

      if (response.ok) {
        setPasswordSuccess("Password changed successfully!");
        setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
        if (updateUser && user) {
          updateUser({ ...user, isFirstLogin: false });
        }
      } else {
        const error = await response.json();
        setPasswordError(error.message || "Failed to change password");
      }
    } catch (err) {
      setPasswordError("Network error. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  };

  // Password strength indicator
  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: "", color: "" };
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    const labels = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"];
    const colors = ["", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500", "bg-emerald-500"];
    
    return { strength, label: labels[strength], color: colors[strength] };
  };

  const passwordStrength = getPasswordStrength(passwords.newPassword);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center text-white text-2xl font-bold shadow-lg">
            {userInitials}
          </div>
          <button className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors">
            <Camera size={14} className="text-muted-foreground" />
          </button>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {profile.firstName} {profile.lastName}
          </h1>
          <p className="text-muted-foreground">{user?.role || "Administrator"}</p>
          <p className="text-sm text-muted-foreground">{profile.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Information Card */}
        <div className="bg-card rounded-2xl border border-border shadow-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <User size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Profile Information</h2>
              <p className="text-xs text-muted-foreground">Update your personal details</p>
            </div>
          </div>

          {profileSuccess && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-500/10 text-green-600 text-sm">
              <Check size={16} />
              {profileSuccess}
            </div>
          )}

          {profileError && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-500/10 text-red-500 text-sm">
              <AlertCircle size={16} />
              {profileError}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">First Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={profile.firstName}
                    onChange={(e) => handleProfileChange("firstName", e.target.value)}
                    className={cn(
                      "w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-muted/50",
                      "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                      "text-foreground transition-all"
                    )}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Last Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={profile.lastName}
                    onChange={(e) => handleProfileChange("lastName", e.target.value)}
                    className={cn(
                      "w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-muted/50",
                      "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                      "text-foreground transition-all"
                    )}
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => handleProfileChange("email", e.target.value)}
                  className={cn(
                    "w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-muted/50",
                    "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                    "text-foreground transition-all"
                  )}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Department</label>
              <div className="relative">
                <Building size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={profile.department}
                  onChange={(e) => handleProfileChange("department", e.target.value)}
                  className={cn(
                    "w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-muted/50",
                    "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                    "text-foreground transition-all"
                  )}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/50 text-sm">
              <Shield size={16} className="text-primary" />
              <span className="text-muted-foreground">Role: </span>
              <span className="font-medium text-foreground capitalize">{user?.role || "admin"}</span>
            </div>

            <button
              type="submit"
              disabled={profileLoading}
              className={cn(
                "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium",
                "gradient-primary text-white shadow-lg",
                "hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              {profileLoading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {profileLoading ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div className="bg-card rounded-2xl border border-border shadow-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
              <Key size={20} className="text-red-500" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Change Password</h2>
              <p className="text-xs text-muted-foreground">Update your security credentials</p>
            </div>
          </div>

          {passwordSuccess && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-500/10 text-green-600 text-sm">
              <Check size={16} />
              {passwordSuccess}
            </div>
          )}

          {passwordError && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-500/10 text-red-500 text-sm">
              <AlertCircle size={16} />
              {passwordError}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Current Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={passwords.currentPassword}
                  onChange={(e) => handlePasswordChange("currentPassword", e.target.value)}
                  className={cn(
                    "w-full pl-10 pr-10 py-2.5 rounded-xl border border-border bg-muted/50",
                    "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                    "text-foreground transition-all"
                  )}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">New Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={passwords.newPassword}
                  onChange={(e) => handlePasswordChange("newPassword", e.target.value)}
                  placeholder="Min 8 characters"
                  className={cn(
                    "w-full pl-10 pr-10 py-2.5 rounded-xl border border-border bg-muted/50",
                    "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                    "text-foreground transition-all"
                  )}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Password strength indicator */}
              {passwords.newPassword && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className={cn(
                          "h-1.5 flex-1 rounded-full transition-colors",
                          i <= passwordStrength.strength ? passwordStrength.color : "bg-muted"
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Strength: <span className="font-medium">{passwordStrength.label}</span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Confirm New Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={passwords.confirmPassword}
                  onChange={(e) => handlePasswordChange("confirmPassword", e.target.value)}
                  className={cn(
                    "w-full pl-10 pr-10 py-2.5 rounded-xl border border-border bg-muted/50",
                    "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                    "text-foreground transition-all",
                    passwords.confirmPassword && passwords.confirmPassword !== passwords.newPassword
                      ? "border-red-500 focus:border-red-500"
                      : ""
                  )}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwords.confirmPassword && passwords.confirmPassword !== passwords.newPassword && (
                <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-muted/50 text-xs text-muted-foreground">
              <p className="font-medium text-foreground mb-1">Password Requirements:</p>
              <ul className="space-y-0.5 list-disc list-inside">
                <li className={passwords.newPassword.length >= 8 ? "text-green-600" : ""}>
                  At least 8 characters
                </li>
                <li className={/[A-Z]/.test(passwords.newPassword) ? "text-green-600" : ""}>
                  One uppercase letter
                </li>
                <li className={/[a-z]/.test(passwords.newPassword) ? "text-green-600" : ""}>
                  One lowercase letter
                </li>
                <li className={/[0-9]/.test(passwords.newPassword) ? "text-green-600" : ""}>
                  One number
                </li>
                <li className={/[^A-Za-z0-9]/.test(passwords.newPassword) ? "text-green-600" : ""}>
                  One special character
                </li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={passwordLoading || passwords.newPassword !== passwords.confirmPassword}
              className={cn(
                "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium",
                "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg",
                "hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              {passwordLoading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />}
              {passwordLoading ? "Changing..." : "Change Password"}
            </button>
          </form>
        </div>
      </div>

      {/* Account Info Card */}
      <div className="bg-card rounded-2xl border border-border shadow-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Account Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-muted/50">
            <p className="text-muted-foreground mb-1">Account Created</p>
            <p className="font-medium text-foreground">
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-muted/50">
            <p className="text-muted-foreground mb-1">Last Login</p>
            <p className="font-medium text-foreground">
              {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : "N/A"}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-muted/50">
            <p className="text-muted-foreground mb-1">Account Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="font-medium text-green-600">Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
