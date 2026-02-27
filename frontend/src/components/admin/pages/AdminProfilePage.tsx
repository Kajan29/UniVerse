import { useState, useRef, useEffect } from "react";
import { 
  User, Mail, Building, Shield, Lock, Eye, EyeOff, 
  Save, Check, AlertCircle, Loader2, Key,
  CheckCircle2, Clock, ArrowLeft, Send, RefreshCw, Calendar, Activity
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";

interface ProfileFormData {
  firstName: string;
  lastName: string;
  email: string;
  department: string;
}

interface PasswordFormData {
  newPassword: string;
  confirmPassword: string;
}

type PasswordStep = "request" | "verify" | "change" | "success";

const API_BASE = "/api/admin";

export const AdminProfilePage = () => {
  const { user, updateUser } = useAuth();
  
  const [profile, setProfile] = useState<ProfileFormData>({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    department: user?.department || "Administration",
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  const [passwordStep, setPasswordStep] = useState<PasswordStep>("request");
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [passwords, setPasswords] = useState<PasswordFormData>({
    newPassword: "",
    confirmPassword: "",
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [otpExpiry, setOtpExpiry] = useState(600);
  const [canResend, setCanResend] = useState(false);
  
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const userInitials = profile.firstName && profile.lastName 
    ? `${profile.firstName[0]}${profile.lastName[0]}`.toUpperCase()
    : "AD";

  useEffect(() => {
    if (passwordStep === "verify" && otpExpiry > 0) {
      const timer = setInterval(() => {
        setOtpExpiry(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [passwordStep, otpExpiry]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProfileChange = (field: keyof ProfileFormData, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
    setProfileError("");
    setProfileSuccess("");
  };

  const handlePasswordChange = (field: keyof PasswordFormData, value: string) => {
    setPasswords(prev => ({ ...prev, [field]: value }));
    setPasswordError("");
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value[0];
    if (!/^\d*$/.test(value)) return;
    
    const newOtp = [...otpCode];
    newOtp[index] = value;
    setOtpCode(newOtp);
    setPasswordError("");

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otpCode];
    paste.split("").forEach((char, i) => {
      if (i < 6) newOtp[i] = char;
    });
    setOtpCode(newOtp);
    if (paste.length === 6) otpRefs.current[5]?.focus();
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
        if (updateUser && user) updateUser({ ...user, ...profile });
        setProfileSuccess("Profile updated successfully!");
      } else {
        const error = await response.json();
        setProfileError(error.message || "Failed to update profile");
      }
    } catch {
      setProfileError("Network error. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  };

  const requestOTP = async () => {
    setPasswordLoading(true);
    setPasswordError("");
    
    try {
      const token = localStorage.getItem("accessToken");
      const response = await fetch(`${API_BASE}/change-password/request-otp`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
      });

      if (response.ok) {
        setPasswordStep("verify");
        setOtpExpiry(600);
        setCanResend(false);
        setOtpCode(["", "", "", "", "", ""]);
      } else {
        const error = await response.json();
        setPasswordError(error.message || "Failed to send verification code");
      }
    } catch {
      setPasswordError("Network error. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const verifyOTP = async () => {
    const code = otpCode.join("");
    if (code.length !== 6) {
      setPasswordError("Please enter the complete 6-digit code");
      return;
    }

    setPasswordLoading(true);
    setPasswordError("");

    try {
      const token = localStorage.getItem("accessToken");
      const response = await fetch(`${API_BASE}/change-password/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ otpCode: code }),
      });

      if (response.ok) {
        setPasswordStep("change");
      } else {
        const error = await response.json();
        setPasswordError(error.message || "Invalid verification code");
      }
    } catch {
      setPasswordError("Network error. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const changePassword = async () => {
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (passwords.newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return;
    }

    setPasswordLoading(true);
    setPasswordError("");

    try {
      const token = localStorage.getItem("accessToken");
      const response = await fetch(`${API_BASE}/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          otpCode: otpCode.join(""),
          newPassword: passwords.newPassword,
          confirmPassword: passwords.confirmPassword,
        }),
      });

      if (response.ok) {
        setPasswordStep("success");
        setPasswords({ newPassword: "", confirmPassword: "" });
        if (updateUser && user) updateUser({ ...user, isFirstLogin: false });
      } else {
        const error = await response.json();
        setPasswordError(error.message || "Failed to change password");
      }
    } catch {
      setPasswordError("Network error. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const resetPasswordFlow = () => {
    setPasswordStep("request");
    setOtpCode(["", "", "", "", "", ""]);
    setPasswords({ newPassword: "", confirmPassword: "" });
    setPasswordError("");
  };

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: "", color: "" };
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    const labels = ["", "Weak", "Fair", "Good", "Strong", "Excellent"];
    const colors = ["", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500", "bg-emerald-500"];
    
    return { strength, label: labels[strength], color: colors[strength] };
  };

  const passwordStrength = getPasswordStrength(passwords.newPassword);

  return (
    <div className="space-y-5">
      {/* Profile Header Banner - matches dashboard gradient-hero style */}
      <div className="gradient-hero rounded-2xl p-5 md:p-7 text-white relative overflow-hidden shadow-card">
        <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute -bottom-16 right-8 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute top-6 right-28 w-24 h-24 rounded-full bg-red-500/15" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-5">
          {/* Avatar */}
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center text-white text-2xl md:text-3xl font-bold border-2 border-white/20">
            {userInitials}
          </div>
          
          {/* Info */}
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              {profile.firstName} {profile.lastName}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-white/70 text-sm">
              <span className="flex items-center gap-1.5">
                <Shield size={14} />
                {user?.role || "Administrator"}
              </span>
              <span className="w-1 h-1 rounded-full bg-white/40 hidden md:block" />
              <span className="flex items-center gap-1.5">
                <Building size={14} />
                {profile.department}
              </span>
              <span className="w-1 h-1 rounded-full bg-white/40 hidden md:block" />
              <span className="flex items-center gap-1.5">
                <Mail size={14} />
                {profile.email}
              </span>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex gap-3 flex-shrink-0">
            <div className="bg-white/10 rounded-xl px-4 py-3 backdrop-blur-sm text-center min-w-[72px] border border-white/10">
              <Calendar size={14} className="text-white/60 mx-auto mb-1" />
              <p className="text-white/60 text-[10px]">Member Since</p>
              <p className="text-white font-semibold text-sm">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }) : "N/A"}
              </p>
            </div>
            <div className="bg-white/10 rounded-xl px-4 py-3 backdrop-blur-sm text-center min-w-[72px] border border-white/10">
              <Activity size={14} className="text-white/60 mx-auto mb-1" />
              <p className="text-white/60 text-[10px]">Last Login</p>
              <p className="text-white font-semibold text-sm">
                {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : "N/A"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Profile Information Card */}
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border shadow-card">
          <div className="px-5 py-4 border-b border-border flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-md">
              <User size={16} className="text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Profile Information</h2>
              <p className="text-xs text-muted-foreground">Update your personal details</p>
            </div>
          </div>

          <div className="p-5">
            {profileSuccess && (
              <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-500/10 text-green-600 text-sm border border-green-200 dark:border-green-900">
                <Check size={16} />
                {profileSuccess}
              </div>
            )}

            {profileError && (
              <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-500/10 text-red-500 text-sm border border-red-200 dark:border-red-900">
                <AlertCircle size={16} />
                {profileError}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">First Name</label>
                  <input
                    type="text"
                    value={profile.firstName}
                    onChange={(e) => handleProfileChange("firstName", e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none text-foreground transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Last Name</label>
                  <input
                    type="text"
                    value={profile.lastName}
                    onChange={(e) => handleProfileChange("lastName", e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none text-foreground transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => handleProfileChange("email", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none text-foreground transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Department</label>
                <input
                  type="text"
                  value={profile.department}
                  onChange={(e) => handleProfileChange("department", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none text-foreground transition-all"
                />
              </div>

              <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                <div className="w-9 h-9 rounded-xl gradient-info flex items-center justify-center">
                  <Shield size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Account Role</p>
                  <p className="font-semibold text-foreground capitalize">{user?.role || "Administrator"}</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm text-green-600 font-medium">Active</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={profileLoading}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-all",
                  "gradient-primary text-white shadow-md hover:shadow-lg",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
              >
                {profileLoading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                {profileLoading ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        </div>

        {/* Password Change Card */}
        <div className="bg-card rounded-2xl border border-border shadow-card">
          <div className="px-5 py-4 border-b border-border flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl gradient-red flex items-center justify-center shadow-md">
              <Key size={16} className="text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Security</h2>
              <p className="text-xs text-muted-foreground">Change your password</p>
            </div>
          </div>

          <div className="p-5">
            {/* Step: Request OTP */}
            {passwordStep === "request" && (
              <div className="space-y-4">
                <div className="text-center py-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl gradient-primary flex items-center justify-center mb-3 shadow-md">
                    <Key size={24} className="text-white" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">Change Password</h3>
                  <p className="text-xs text-muted-foreground">
                    We'll send a verification code to your email for security.
                  </p>
                </div>
                
                <div className="p-3 rounded-xl bg-muted/50 border border-border">
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-muted-foreground" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Code will be sent to</p>
                      <p className="text-sm font-medium text-foreground">{profile.email}</p>
                    </div>
                  </div>
                </div>

                {passwordError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 text-red-500 text-xs border border-red-200 dark:border-red-900">
                    <AlertCircle size={14} />
                    {passwordError}
                  </div>
                )}

                <button
                  onClick={requestOTP}
                  disabled={passwordLoading}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm",
                    "gradient-red text-white shadow-md hover:shadow-lg transition-all",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {passwordLoading ? (
                    <><Loader2 size={16} className="animate-spin" /> Sending...</>
                  ) : (
                    <><Send size={16} /> Send Verification Code</>
                  )}
                </button>
              </div>
            )}

            {/* Step: Verify OTP */}
            {passwordStep === "verify" && (
              <div className="space-y-4">
                <button
                  onClick={resetPasswordFlow}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft size={14} /> Back
                </button>

                <div className="text-center">
                  <div className="w-12 h-12 mx-auto rounded-xl gradient-info flex items-center justify-center mb-3 shadow-md">
                    <Mail size={20} className="text-white" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">Enter Code</h3>
                  <p className="text-xs text-muted-foreground">
                    6-digit code sent to your email
                  </p>
                </div>

                <div className="flex justify-center gap-1.5" onPaste={handleOtpPaste}>
                  {otpCode.map((digit, index) => (
                    <input
                      key={index}
                      ref={el => otpRefs.current[index] = el}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className={cn(
                        "w-10 h-11 text-center text-lg font-bold rounded-xl border-2 transition-all",
                        "focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none",
                        "bg-muted/50 text-foreground",
                        digit ? "border-primary" : "border-border"
                      )}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-center gap-2 text-xs">
                  <Clock size={12} className="text-muted-foreground" />
                  {otpExpiry > 0 ? (
                    <span className="text-muted-foreground">
                      Expires in <span className="font-mono font-medium text-foreground">{formatTime(otpExpiry)}</span>
                    </span>
                  ) : (
                    <span className="text-red-500">Code expired</span>
                  )}
                </div>

                {passwordError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-500/10 text-red-500 text-xs border border-red-200 dark:border-red-900">
                    <AlertCircle size={14} />
                    {passwordError}
                  </div>
                )}

                <button
                  onClick={verifyOTP}
                  disabled={passwordLoading || otpCode.join("").length !== 6}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm",
                    "gradient-info text-white shadow-md hover:shadow-lg transition-all",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {passwordLoading ? (
                    <><Loader2 size={16} className="animate-spin" /> Verifying...</>
                  ) : (
                    <><Check size={16} /> Verify Code</>
                  )}
                </button>

                {canResend && (
                  <button
                    onClick={requestOTP}
                    disabled={passwordLoading}
                    className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-primary hover:underline"
                  >
                    <RefreshCw size={12} /> Resend code
                  </button>
                )}
              </div>
            )}

            {/* Step: Change Password */}
            {passwordStep === "change" && (
              <div className="space-y-4">
                <button
                  onClick={resetPasswordFlow}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft size={14} /> Start Over
                </button>

                <div className="text-center">
                  <div className="w-12 h-12 mx-auto rounded-xl gradient-success flex items-center justify-center mb-3 shadow-md">
                    <CheckCircle2 size={20} className="text-white" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">Set New Password</h3>
                  <p className="text-xs text-muted-foreground">Identity verified successfully</p>
                </div>

                {passwordError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-500/10 text-red-500 text-xs border border-red-200 dark:border-red-900">
                    <AlertCircle size={14} />
                    {passwordError}
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={passwords.newPassword}
                        onChange={(e) => handlePasswordChange("newPassword", e.target.value)}
                        placeholder="Enter new password"
                        className="w-full px-3 pr-9 py-2 rounded-xl border border-border bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none text-foreground text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {passwords.newPassword && (
                      <div className="mt-1.5">
                        <div className="flex gap-0.5 mb-1">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <div
                              key={i}
                              className={cn(
                                "h-1 flex-1 rounded-full transition-colors",
                                i <= passwordStrength.strength ? passwordStrength.color : "bg-muted"
                              )}
                            />
                          ))}
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Strength: <span className="font-medium">{passwordStrength.label}</span>
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={passwords.confirmPassword}
                        onChange={(e) => handlePasswordChange("confirmPassword", e.target.value)}
                        placeholder="Confirm password"
                        className={cn(
                          "w-full px-3 pr-9 py-2 rounded-xl border bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none text-foreground text-sm",
                          passwords.confirmPassword && passwords.confirmPassword !== passwords.newPassword
                            ? "border-red-500" : "border-border"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {passwords.confirmPassword && passwords.confirmPassword !== passwords.newPassword && (
                      <p className="mt-1 text-[10px] text-red-500">Passwords do not match</p>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-muted/50 border border-border text-[10px]">
                    <p className="font-medium text-foreground mb-1.5">Requirements:</p>
                    <div className="grid grid-cols-2 gap-1 text-muted-foreground">
                      <div className={cn(passwords.newPassword.length >= 8 && "text-green-600")}>
                        ✓ 8+ characters
                      </div>
                      <div className={cn(/[A-Z]/.test(passwords.newPassword) && "text-green-600")}>
                        ✓ Uppercase
                      </div>
                      <div className={cn(/[a-z]/.test(passwords.newPassword) && "text-green-600")}>
                        ✓ Lowercase
                      </div>
                      <div className={cn(/[0-9]/.test(passwords.newPassword) && "text-green-600")}>
                        ✓ Number
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={changePassword}
                  disabled={passwordLoading || passwords.newPassword !== passwords.confirmPassword || passwords.newPassword.length < 8}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm",
                    "gradient-success text-white shadow-md hover:shadow-lg transition-all",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {passwordLoading ? (
                    <><Loader2 size={16} className="animate-spin" /> Changing...</>
                  ) : (
                    <><Lock size={16} /> Change Password</>
                  )}
                </button>
              </div>
            )}

            {/* Step: Success */}
            {passwordStep === "success" && (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full gradient-success flex items-center justify-center shadow-lg">
                  <CheckCircle2 size={32} className="text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground mb-1">Password Changed!</h3>
                  <p className="text-xs text-muted-foreground">
                    A confirmation email has been sent.
                  </p>
                </div>
                <button
                  onClick={resetPasswordFlow}
                  className="px-5 py-2 rounded-xl bg-muted border border-border text-foreground text-sm hover:bg-muted/80 transition-colors"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
