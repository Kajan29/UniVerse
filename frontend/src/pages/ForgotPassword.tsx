import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { GraduationCap, ArrowLeft, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, Loader2, KeyRound, ShieldCheck } from 'lucide-react';

type Step = 'email' | 'otp' | 'reset' | 'success';

function ForgotPassword() {
  const navigate = useNavigate();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [heroAnimated, setHeroAnimated] = useState(false);

  // Step management
  const [step, setStep] = useState<Step>('email');

  // Email step
  const [email, setEmail] = useState('');

  // OTP step
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Reset step
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Shared state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const img = new Image();
    img.onload = () => setImageLoaded(true);
    img.src = '/images/login.jpg';

    const heroTimer = window.setTimeout(() => setHeroAnimated(true), 80);
    return () => window.clearTimeout(heroTimer);
  }, []);

  // ---- Send OTP / Forgot password request ----
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSuccessMsg('A verification code has been sent to your email.');
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ---- OTP input handling ----
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    for (let i = 0; i < pasteData.length; i++) {
      newOtp[i] = pasteData[i];
    }
    setOtp(newOtp);
    const nextEmpty = pasteData.length < 6 ? pasteData.length : 5;
    otpRefs.current[nextEmpty]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit code.');
      return;
    }

    setLoading(true);
    try {
      await authService.verifyResetOtp(email, otpCode);
      setSuccessMsg('Verification successful. You can now reset your password.');
      setStep('reset');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  // ---- Reset password ----
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(email, otp.join(''), newPassword);
      setStep('success');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ---- Resend OTP ----
  const handleResendOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSuccessMsg('A new verification code has been sent.');
      setOtp(['', '', '', '', '', '']);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  // ---- Step indicators ----
  const stepIndex = step === 'email' ? 0 : step === 'otp' ? 1 : step === 'reset' ? 2 : 3;

  // Password strength calculation
  const getPasswordStrength = () => {
    if (newPassword.length >= 12 && /[A-Z]/.test(newPassword) && /\d/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)) return 4;
    if (newPassword.length >= 8 && /[A-Z]/.test(newPassword) && /\d/.test(newPassword)) return 3;
    if (newPassword.length >= 8) return 2;
    if (newPassword.length > 0) return 1;
    return 0;
  };

  const strengthColors = ['', 'bg-red-500', 'bg-amber-500', 'bg-blue-500', 'bg-green-500'];
  const strength = getPasswordStrength();

  const handleBack = () => {
    if (step === 'email') navigate('/login');
    else if (step === 'otp') { setStep('email'); setError(''); setSuccessMsg(''); }
    else if (step === 'reset') { setStep('otp'); setError(''); }
  };

  return (
    <div className="min-h-screen flex overflow-hidden bg-slate-100 dark:bg-slate-950 lg:p-4 lg:gap-4">
      {/* Left Panel - Image with Overlay and Branding */}
      <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden items-center justify-center bg-gradient-to-br from-green-400 to-green-600 group rounded-3xl shadow-2xl">
        {/* Background Image - Always Visible */}
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `url('/images/login.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 30%',
            opacity: imageLoaded ? 1 : 0.85,
            transform: heroAnimated ? 'scale(1)' : 'scale(1.08)',
            filter: imageLoaded ? 'blur(0px)' : 'blur(2px)',
            transition: 'opacity 0.9s ease-out, transform 5.5s cubic-bezier(0.2, 0.7, 0.2, 1), filter 0.9s ease-out',
          }}
        />
        
        {/* Gradient Overlay with Animation */}
        <div className="absolute inset-0 animate-pulse-overlay" style={{
          background: 'linear-gradient(135deg, rgba(12, 26, 20, 0.48) 0%, rgba(16, 34, 27, 0.42) 30%, rgba(10, 24, 19, 0.46) 60%, rgba(8, 18, 14, 0.55) 100%)',
          zIndex: 5
        }} />

        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.12), transparent 42%), radial-gradient(circle at 85% 80%, rgba(0,0,0,0.32), transparent 45%)',
            zIndex: 6,
          }}
        />
        
        {/* Decorative animated elements */}
        <div className="absolute inset-0 opacity-20 z-0">
          <div className="animate-float-circle absolute top-20 left-20 w-64 h-64 rounded-full border border-white/30" />
          <div className="animate-float-circle absolute bottom-32 right-16 w-96 h-96 rounded-full border border-white/20" style={{animationDelay: '0.5s'}} />
          <div className="animate-float-circle absolute top-1/2 left-1/3 w-48 h-48 rounded-full border border-white/15" style={{animationDelay: '1s'}} />
        </div>

        {/* Content - Animated from left */}
        <div className="relative z-10 max-w-lg animate-slide-in-left rounded-3xl bg-black/20 backdrop-blur-[2px] p-8 border border-white/10 shadow-2xl">
          {/* Logo */}
          <div className="flex items-center gap-4 mb-10 animate-fade-in" style={{animationDelay: '0.2s'}}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-primary shadow-lg animate-soft-bounce">
              <GraduationCap className="w-9 h-9 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.45)]"><span className="text-primary">U</span>NIVERSE</h1>
              <p className="text-white/80 text-sm font-medium tracking-widest uppercase [text-shadow:0_2px_14px_rgba(0,0,0,0.4)]">Management System</p>
            </div>
          </div>

          {/* Tagline */}
          <h2 className="text-4xl font-semibold text-white leading-tight mb-6 animate-fade-in [text-shadow:0_3px_18px_rgba(0,0,0,0.42)]" style={{animationDelay: '0.4s'}}>
            Secure Account<br />
            <span className="text-primary">Recovery</span>
          </h2>

          <p className="hidden 2xl:block text-white/75 text-lg leading-relaxed mb-10 animate-fade-in" style={{animationDelay: '0.6s'}}>
            Don't worry, we'll help you get back into your account. Follow the simple steps to reset your password securely.
          </p>

          {/* Steps preview */}
          <div className="hidden 2xl:block space-y-4">
            {[
              { icon: Mail, text: 'Enter your email address', delay: '0.8s' },
              { icon: KeyRound, text: 'Verify with OTP code', delay: '1s' },
              { icon: ShieldCheck, text: 'Create new password', delay: '1.2s' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-white/70 animate-fade-in" style={{animationDelay: item.delay}}>
                <item.icon className="w-5 h-5" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-slate-50 dark:bg-slate-900 lg:rounded-3xl lg:border lg:border-slate-200/70 lg:dark:border-slate-800 lg:shadow-2xl">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10 justify-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-navy"><span className="text-primary">U</span>NIVERSE</span>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8 sm:p-10">
            {/* Back button */}
            {step !== 'success' && (
              <button
                onClick={handleBack}
                className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors mb-6"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}

            {/* Step Indicator */}
            {step !== 'success' && (
              <div className="flex gap-2 mb-8">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                      i <= stepIndex ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {/* Success Message */}
            {successMsg && step !== 'success' && (
              <div className="mb-6 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-600 dark:text-green-400">{successMsg}</p>
              </div>
            )}

            {/* ========== STEP 1: EMAIL ========== */}
            {step === 'email' && (
              <>
                <div className="mb-8">
                  <h3 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
                    Forgot Password?
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400">
                    Enter your email and we'll send you a verification code
                  </p>
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/50 dark:bg-amber-900/20 dark:text-amber-200">
                    Instruction: Use the same email you used to sign in. Then check your inbox and spam folder for the code.
                  </div>
                </div>

                <form onSubmit={handleSendOtp} className="space-y-6">
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        id="email"
                        type="email"
                        placeholder="you@university.edu"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError(''); }}
                        className="w-full h-12 pl-12 pr-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        autoFocus
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-primary hover:bg-primary-dark"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      'Send Verification Code'
                    )}
                  </button>
                </form>

                <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
                  Remember your password?{' '}
                  <button
                    onClick={() => navigate('/login')}
                    className="text-primary hover:text-primary-dark font-medium transition-colors"
                  >
                    Sign In
                  </button>
                </p>
              </>
            )}

            {/* ========== STEP 2: OTP ========== */}
            {step === 'otp' && (
              <>
                <div className="mb-8">
                  <h3 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
                    Check Your Email
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400">
                    We sent a 6-digit code to{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-200">{email}</span>
                  </p>
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/50 dark:bg-amber-900/20 dark:text-amber-200">
                    Instruction: Enter all 6 digits in order. You can paste the full code directly into the boxes.
                  </div>
                </div>

                <form onSubmit={handleVerifyOtp} className="space-y-6">
                  <div
                    className="flex gap-2 sm:gap-3 justify-center"
                    onPaste={handleOtpPaste}
                  >
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => { otpRefs.current[idx] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        autoFocus={idx === 0}
                        className="w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-semibold rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-primary hover:bg-primary-dark"
                  >
                    Verify Code
                  </button>
                </form>

                <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
                  Didn't receive the code?{' '}
                  <button
                    onClick={handleResendOtp}
                    disabled={loading}
                    className="text-primary hover:text-primary-dark font-medium transition-colors disabled:opacity-50"
                  >
                    Resend
                  </button>
                </p>
              </>
            )}

            {/* ========== STEP 3: RESET PASSWORD ========== */}
            {step === 'reset' && (
              <>
                <div className="mb-8">
                  <h3 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
                    Reset Password
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400">
                    Create a strong new password for your account
                  </p>
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/50 dark:bg-amber-900/20 dark:text-amber-200">
                    Instruction: Use at least 8 characters, and include uppercase letters, numbers, and symbols for better security.
                  </div>
                </div>

                <form onSubmit={handleResetPassword} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="newPassword" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        id="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="At least 8 characters"
                        value={newPassword}
                        onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                        className="w-full h-12 pl-12 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        autoFocus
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
                  </div>

                  {/* Password strength */}
                  <div>
                    <div className="flex gap-1 mb-2">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-all ${
                            i <= strength ? strengthColors[strength] : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">
                      Use 8+ characters with uppercase, numbers & symbols
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                        className="w-full h-12 pl-12 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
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

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-primary hover:bg-primary-dark"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Resetting...
                      </>
                    ) : (
                      'Reset Password'
                    )}
                  </button>
                </form>
              </>
            )}

            {/* ========== SUCCESS ========== */}
            {step === 'success' && (
              <div className="text-center py-6">
                <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center bg-green-500">
                  <CheckCircle2 className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
                  Password Reset!
                </h3>
                <p className="text-slate-500 dark:text-slate-400 mb-8">
                  Your password has been successfully reset. You can now sign in with your new password.
                </p>
                <button
                  onClick={() => navigate('/login')}
                  className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-slate-400 mt-8">
            © {new Date().getFullYear()} UniVerse. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
