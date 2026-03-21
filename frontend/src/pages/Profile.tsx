import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { 
  LogOut, 
  Mail, 
  User as UserIcon, 
  Shield, 
  Users, 
  Award,
  ArrowLeft,
  Settings,
  LayoutDashboard,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Send,
  ArrowLeftCircle,
  RefreshCw,
  Clock
} from 'lucide-react';

type PasswordStep = 'request' | 'verify' | 'change' | 'success';

const clubTypeColors: Record<string, string> = {
  MediaClub: 'bg-blue-100 text-blue-800 border-blue-200',
  SportsClub: 'bg-orange-100 text-orange-800 border-orange-200',
  EventManagement: 'bg-purple-100 text-purple-800 border-purple-200',
};

const positionColors: Record<string, string> = {
  President: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  VicePresident: 'bg-amber-100 text-amber-800 border-amber-200',
  Secretary: 'bg-green-100 text-green-800 border-green-200',
  Treasurer: 'bg-teal-100 text-teal-800 border-teal-200',
  Member: 'bg-gray-100 text-gray-800 border-gray-200',
};

function Profile() {
  const { user, logout, getLeadershipClubs, isAdmin } = useAuth();
  const navigate = useNavigate();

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

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Get welcome message based on role
  const getWelcomeMessage = () => {
    if (isAdmin()) {
      return `Welcome back, Administrator ${user?.firstName}!`;
    }
    
    const leadershipClubs = getLeadershipClubs();
    if (leadershipClubs.length > 0) {
      const primaryClub = leadershipClubs[0];
      return `Welcome back, ${primaryClub.positionDisplayName} ${user?.firstName}!`;
    }
    
    if (user?.clubMemberships && user.clubMemberships.length > 0) {
      return `Welcome back, Club Member ${user?.firstName}!`;
    }
    
    return `Welcome back, ${user?.firstName}!`;
  };

  // Get dashboard link based on leadership roles
  const getDashboardLink = () => {
    if (isAdmin()) return "/admin/dashboard";
    const leadershipClubs = getLeadershipClubs();
    if (leadershipClubs.length === 0) return null;
    if (leadershipClubs.some(c => c.clubType === "EventManagement")) return "/events-manage";
    if (leadershipClubs.some(c => c.clubType === "SportsClub")) return "/sports-manage";
    if (leadershipClubs.some(c => c.clubType === "MediaClub")) return "/media";
    return null;
  };

  const dashboardLink = getDashboardLink();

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
    const code = otpCode.join('');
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

    if (!verifiedOtpCode) {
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
      await authService.changePasswordWithOtp(verifiedOtpCode, newPassword, confirmPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStep('success');
      setPasswordSuccess('Password changed successfully.');
    } catch (err: any) {
      setPasswordError(err.response?.data?.message || 'Failed to change password. Please try again.');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Back Button */}
          <Button variant="ghost" size="sm" className="mb-6" asChild>
            <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>

          {/* Welcome Banner */}
          <Card className="mb-8 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground border-none shadow-lg">
            <CardContent className="flex items-center gap-6 py-8">
              <Avatar className="h-20 w-20 border-4 border-white/30">
                <AvatarFallback className="bg-white/20 text-primary-foreground text-2xl font-bold">
                  {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{getWelcomeMessage()}</h1>
                <p className="text-primary-foreground/80">
                  {user?.email}
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            {/* User Information */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="h-5 w-5 text-primary" />
                  Personal Information
                </CardTitle>
                <CardDescription>Your account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <UserIcon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p className="font-medium">{user?.firstName} {user?.lastName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{user?.email}</p>
                  </div>
                </div>
                {user?.username && (
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <UserIcon className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Username</p>
                      <p className="font-medium">@{user.username}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Shield className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Account Type</p>
                    <Badge variant="outline" className="mt-1">
                      {user?.userType === 'Admin' ? 'Administrator' : 'Student'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Club Memberships */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Club Memberships
                </CardTitle>
                <CardDescription>Your club affiliations and positions</CardDescription>
              </CardHeader>
              <CardContent>
                {user?.clubMemberships && user.clubMemberships.length > 0 ? (
                  <div className="space-y-3">
                    {user.clubMemberships.map((membership, index) => (
                      <div 
                        key={index} 
                        className={`p-4 rounded-lg border ${membership.isLeadership ? 'bg-primary/5 border-primary/20' : 'bg-muted/50 border-muted'}`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge className={clubTypeColors[membership.clubType] || 'bg-gray-100'}>
                              {membership.clubDisplayName}
                            </Badge>
                            <div className="mt-2 flex items-center gap-2">
                              {membership.isLeadership && (
                                <Award className="h-4 w-4 text-yellow-600" />
                              )}
                              <Badge variant="outline" className={positionColors[membership.position] || ''}>
                                {membership.positionDisplayName}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No club memberships yet</p>
                    <p className="text-sm mt-1">Join a club to get started!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-primary" />
                Security
              </CardTitle>
              <CardDescription>Request OTP, verify, then change password</CardDescription>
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
                  <Button type="button" onClick={requestOtp} disabled={passwordLoading} className="w-full md:w-auto flex items-center gap-2">
                    {passwordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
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
                    <label className="block text-sm font-medium">Enter 6-digit OTP</label>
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
                          className="h-11 w-11 rounded-lg border text-center text-lg font-semibold focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {otpExpiry > 0 ? `OTP expires in ${formatTime(otpExpiry)}` : 'OTP expired'}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="button" onClick={verifyOtp} disabled={passwordLoading || otpCode.join('').length !== 6} className="flex items-center gap-2">
                      {passwordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Verify OTP
                    </Button>

                    {canResendOtp && (
                      <Button type="button" variant="outline" onClick={requestOtp} disabled={passwordLoading} className="flex items-center gap-2">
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

                  <div>
                    <label htmlFor="newPassword" className="block text-sm font-medium mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <KeyRound className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <input
                        id="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 border rounded-lg bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                    <p className="mt-1 text-xs text-muted-foreground">
                      Must include uppercase, lowercase, number, and special character.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <KeyRound className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 border rounded-lg bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary"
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

                  <Button type="submit" disabled={passwordLoading} className="w-full md:w-auto flex items-center gap-2">
                    {passwordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    {passwordLoading ? 'Changing Password...' : 'Change Password'}
                  </Button>
                </form>
              )}

              {passwordStep === 'success' && (
                <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
                  <p className="text-sm font-medium text-green-800">Password changed successfully.</p>
                  <Button type="button" variant="outline" onClick={resetPasswordFlow} className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" /> Change again
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card className="mt-6 shadow-sm">
            <CardContent className="flex flex-wrap gap-4 py-6">
              {dashboardLink && (
                <Button asChild className="flex items-center gap-2">
                  <Link to={dashboardLink}>
                    <LayoutDashboard className="h-4 w-4" />
                    Go to Dashboard
                  </Link>
                </Button>
              )}
              <Button variant="outline" asChild className="flex items-center gap-2">
                <Link to="/settings">
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleLogout}
                className="flex items-center gap-2 ml-auto"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Profile;
