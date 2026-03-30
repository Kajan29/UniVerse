import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
  KeyRound,
  Bell,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Send,
  ArrowLeftCircle,
  RefreshCw,
  Clock,
  Settings,
  Moon,
  Sun,
  Mail
} from 'lucide-react';

type PasswordStep = 'request' | 'verify' | 'change' | 'success';

export default function ProfileSettings() {
  const { user, logout } = useAuth();
  const { toast } = useToast();

  // Password change state
  const [passwordStep, setPasswordStep] = useState<PasswordStep>('request');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [verifiedOtpCode, setVerifiedOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [otpExpiry, setOtpExpiry] = useState(600);
  const [canResendOtp, setCanResendOtp] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Settings state
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (passwordStep !== 'verify' || otpExpiry <= 0) return;

    const timer = setInterval(() => {
      setOtpExpiry((prev) => {
        if (prev <= 1) {
          setCanResendOtp(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [passwordStep, otpExpiry]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (!/[A-Z]/.test(password)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(password)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/[0-9]/.test(password)) {
      return 'Password must contain at least one number';
    }
    if (!/[!@#$%^&*]/.test(password)) {
      return 'Password must contain at least one special character (!@#$%^&*)';
    }
    return null;
  };

  const resetPasswordFlow = () => {
    setPasswordStep('request');
    setOtpCode(['', '', '', '', '', '']);
    setVerifiedOtpCode('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordSuccess('');
    setOtpExpiry(600);
    setCanResendOtp(false);
  };

  const requestOtp = async () => {
    setPasswordLoading(true);
    setPasswordError('');
    setPasswordSuccess('');

    try {
      await authService.requestPasswordChangeOtp();
      setPasswordStep('verify');
      setOtpCode(['', '', '', '', '', '']);
      setOtpExpiry(600);
      setCanResendOtp(false);
      toast({
        title: 'OTP Sent',
        description: 'Check your email for the verification code',
      });
    } catch (err: any) {
      setPasswordError(err.response?.data?.message || 'Failed to send verification code. Please try again.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value[0];
    if (!/^\d*$/.test(value)) return;

    const next = [...otpCode];
    next[index] = value;
    setOtpCode(next);
    setPasswordError('');

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedDigits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const next = ['', '', '', '', '', ''];
    pastedDigits.split('').forEach((digit, idx) => {
      if (idx < 6) next[idx] = digit;
    });

    setOtpCode(next);
    setPasswordError('');

    if (pastedDigits.length >= 1) {
      otpRefs.current[Math.min(pastedDigits.length - 1, 5)]?.focus();
    }
  };

  const verifyOtp = async () => {
    const code = otpCode.join('').trim();
    if (code.length !== 6) {
      setPasswordError('Please enter the full 6-digit OTP code.');
      return;
    }

    setPasswordLoading(true);
    setPasswordError('');

    try {
      await authService.verifyPasswordChangeOtp(code);
      setVerifiedOtpCode(code);
      setPasswordStep('change');
      setPasswordSuccess('OTP verified. You can now set a new password.');
    } catch (err: any) {
      setPasswordError(err.response?.data?.message || 'Invalid OTP code.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const changePasswordWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    const code = verifiedOtpCode.trim();

    if (!code) {
      setPasswordError('Please verify OTP before changing password.');
      return;
    }

    if (!newPassword.trim()) {
      setPasswordError('Please enter a new password.');
      return;
    }

    const validationError = validatePassword(newPassword);
    if (validationError) {
      setPasswordError(validationError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await authService.changePasswordWithOtp(code, newPassword, confirmPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStep('success');
      setPasswordSuccess('Password changed successfully.');
      toast({
        title: 'Success',
        description: 'Your password has been changed successfully',
      });
    } catch (err: any) {
      setPasswordError(err.response?.data?.message || 'Failed to change password. Please try again.');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>
            Update your password using OTP verification
          </CardDescription>
        </CardHeader>
        <CardContent>
          {passwordSuccess && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
              <p className="text-sm text-green-800">{passwordSuccess}</p>
            </div>
          )}

          {passwordError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <p className="text-sm text-red-800">{passwordError}</p>
            </div>
          )}

          {passwordStep === 'request' && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                We will send a 6-digit OTP to your email address ({user?.email}).
              </p>
              <Button
                onClick={requestOtp}
                disabled={passwordLoading}
                className="gap-2"
              >
                {passwordLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {passwordLoading ? 'Sending OTP...' : 'Send OTP'}
              </Button>
            </div>
          )}

          {passwordStep === 'verify' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={resetPasswordFlow}
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeftCircle className="h-4 w-4" /> Back
              </button>

              <div className="space-y-2" onPaste={handleOtpPaste}>
                <Label>Enter 6-digit OTP</Label>
                <div className="flex gap-2">
                  {otpCode.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="h-12 w-12 rounded-lg border text-center text-lg font-semibold focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  ))}
                </div>
              </div>

              <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {otpExpiry > 0 ? `OTP expires in ${formatTime(otpExpiry)}` : 'OTP expired'}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  onClick={verifyOtp}
                  disabled={passwordLoading || otpCode.join('').length !== 6}
                  className="gap-2"
                >
                  {passwordLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Verify OTP
                </Button>

                {canResendOtp && (
                  <Button
                    variant="outline"
                    onClick={requestOtp}
                    disabled={passwordLoading}
                    className="gap-2"
                  >
                    <RefreshCw className="h-4 w-4" /> Resend OTP
                  </Button>
                )}
              </div>
            </div>
          )}

          {passwordStep === 'change' && (
            <form onSubmit={changePasswordWithOtp} className="space-y-4">
              <button
                type="button"
                onClick={resetPasswordFlow}
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeftCircle className="h-4 w-4" /> Start over
              </button>

              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Input
                    id="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-10 pr-10"
                    placeholder="Enter new password"
                    disabled={passwordLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Must include uppercase, lowercase, number, and special character.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 pr-10"
                    placeholder="Confirm new password"
                    disabled={passwordLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={passwordLoading} className="gap-2">
                {passwordLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {passwordLoading ? 'Changing Password...' : 'Change Password'}
              </Button>
            </form>
          )}

          {passwordStep === 'success' && (
            <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
              <p className="text-sm font-medium text-green-800">Password changed successfully.</p>
              <Button variant="outline" onClick={resetPasswordFlow} className="gap-2">
                <RefreshCw className="h-4 w-4" /> Change again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            Notifications
          </CardTitle>
          <CardDescription>
            Configure how you receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <Label htmlFor="email-notifications">Email Notifications</Label>
              </div>
              <p className="text-sm text-muted-foreground">
                Receive updates about bookings, tickets, and events
              </p>
            </div>
            <Switch
              id="email-notifications"
              checked={emailNotifications}
              onCheckedChange={setEmailNotifications}
            />
          </div>
        </CardContent>
      </Card>

      {/* Account Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium">{user?.email}</p>
            </div>
            <div className="p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">Account Type</p>
              <p className="font-medium">{user?.userType === 'Admin' ? 'Administrator' : 'Student'}</p>
            </div>
          </div>

          <Separator />

          <div>
            <h4 className="font-medium text-red-600 mb-2">Danger Zone</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Once you logout, you will need to sign in again to access your account.
            </p>
            <Button
              variant="outline"
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              onClick={() => logout()}
            >
              Logout from all devices
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
