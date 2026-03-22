import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { GraduationCap, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, Loader2, ShieldCheck, Home } from 'lucide-react';

function ChangePassword() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [imageLoaded, setImageLoaded] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setImageLoaded(true);
    img.src = '/images/login.jpg';
  }, []);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentPassword.trim()) {
      setError('Please enter your current password.');
      return;
    }

    if (!newPassword.trim()) {
      setError('Please enter a new password.');
      return;
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setError('New password must be different from current password.');
      return;
    }

    setLoading(true);
    try {
      await authService.changePassword(currentPassword, newPassword);

      // Update user state to clear first login flag
      if (user) {
        updateUser({ ...user, isFirstLogin: false });
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex overflow-hidden">
        <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center bg-gradient-to-br from-green-400 to-green-600">
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `url('/images/login.jpg')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 30%',
              backgroundAttachment: 'fixed',
              opacity: imageLoaded ? 1 : 0.85,
              transition: 'opacity 0.8s ease-out',
            }}
          />
          <div className="absolute inset-0 animate-pulse-overlay" style={{
            background: 'linear-gradient(135deg, rgba(20, 40, 30, 0.25) 0%, rgba(30, 50, 40, 0.35) 30%, rgba(25, 45, 35, 0.35) 60%, rgba(20, 40, 30, 0.25) 100%)',
            zIndex: 5
          }} />
        </div>
        
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-slate-50 dark:bg-slate-900">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8 sm:p-10 text-center w-full max-w-md animate-slide-up">
            <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center bg-gradient-to-br from-green-500 to-green-600">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
              Password Changed!
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-8">
              Your password has been successfully updated. Redirecting to dashboard...
            </p>
            <div className="flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex overflow-hidden">
      {/* Left Panel - Image with Overlay and Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center bg-gradient-to-br from-green-400 to-green-600">
        {/* Background Image - Always Visible */}
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `url('/images/login.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 30%',
            backgroundAttachment: 'fixed',
            opacity: imageLoaded ? 1 : 0.85,
            transition: 'opacity 0.8s ease-out',
          }}
        />
        
        {/* Gradient Overlay with Animation */}
        <div className="absolute inset-0 animate-pulse-overlay" style={{
          background: 'linear-gradient(135deg, rgba(20, 40, 30, 0.25) 0%, rgba(30, 50, 40, 0.35) 30%, rgba(25, 45, 35, 0.35) 60%, rgba(20, 40, 30, 0.25) 100%)',
          zIndex: 5
        }} />
        
        {/* Decorative animated elements */}
        <div className="absolute inset-0 opacity-20 z-0">
          <div className="animate-float-circle absolute top-20 left-20 w-64 h-64 rounded-full border border-white/30" />
          <div className="animate-float-circle absolute bottom-32 right-16 w-96 h-96 rounded-full border border-white/20" style={{animationDelay: '0.5s'}} />
          <div className="animate-float-circle absolute top-1/2 left-1/3 w-48 h-48 rounded-full border border-white/15" style={{animationDelay: '1s'}} />
        </div>

        {/* Content - Animated from left */}
        <div className="relative z-10 max-w-lg animate-slide-in-left">
          {/* Logo */}
          <div className="flex items-center gap-4 mb-10 animate-fade-in" style={{animationDelay: '0.2s'}}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-primary shadow-lg animate-soft-bounce">
              <GraduationCap className="w-9 h-9 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-white"><span className="text-primary">U</span>NIVERSE</h1>
              <p className="text-white/70 text-sm font-medium tracking-widest uppercase">Management System</p>
            </div>
          </div>

          {/* Tagline */}
          <h2 className="text-4xl font-semibold text-white leading-tight mb-6 animate-fade-in" style={{animationDelay: '0.4s'}}>
            Secure Your<br />
            <span className="text-primary">Account</span>
          </h2>

          <p className="text-white/60 text-lg leading-relaxed mb-10 animate-fade-in" style={{animationDelay: '0.6s'}}>
            Keep your university account safe by regularly updating your password with a strong, unique combination.
          </p>

          {/* Features */}
          <div className="space-y-4">
            {[
              { icon: '🔒', text: 'Strong password protection', delay: '0.8s' },
              { icon: '✓', text: 'Quick and easy process', delay: '1s' },
              { icon: '⚡', text: 'Instant activation', delay: '1.2s' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-white/70 animate-fade-in" style={{animationDelay: item.delay}}>
                <span className="text-xl">{item.icon}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex flex-col p-6 sm:p-12 bg-slate-50 dark:bg-slate-900">
        {/* Back to Home Button */}
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-primary transition-colors mb-6 w-fit"
        >
          <Home className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md">
            {/* Mobile Logo */}
            <div className="lg:hidden flex items-center gap-3 mb-10 justify-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-extrabold text-navy"><span className="text-primary">U</span>NIVERSE</span>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8 sm:p-10 animate-slide-up">
              {/* Header */}
              <div className="mb-8">
                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
                  Change Password
                </h3>
                <p className="text-slate-500 dark:text-slate-400">
                  {user?.isFirstLogin 
                    ? 'Please set a new password to secure your account'
                    : 'Update your password to keep your account secure'}
                </p>
              </div>

              {/* Alert messages */}
              {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              {user?.isFirstLogin && (
                <div className="mb-6 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    This is your first login. You must change your password to continue.
                  </p>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Current Password */}
                <div className="space-y-2">
                  <label htmlFor="currentPassword" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Current Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      id="currentPassword"
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full h-12 pl-12 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      placeholder="Enter current password"
                      disabled={loading}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div className="space-y-2">
                  <label htmlFor="newPassword" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      id="newPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full h-12 pl-12 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      placeholder="At least 8 characters"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Must be 8+ characters with uppercase, lowercase, number & special character
                  </p>
                </div>

                {/* Confirm Password */}
                <div className="space-y-2">
                  <label htmlFor="confirmPassword" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-12 pl-12 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      placeholder="Confirm new password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-primary hover:bg-primary-dark"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Changing Password...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-5 h-5" />
                      Change Password
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Footer */}
            <p className="text-center text-xs text-slate-400 mt-8">
              © {new Date().getFullYear()} UniVerse. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChangePassword;
