import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';

type Step = 'email' | 'otp' | 'reset' | 'success';

function ForgotPassword() {
  const navigate = useNavigate();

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
  const [resetToken, setResetToken] = useState('');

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

    // The OTP serves as the reset token
    setResetToken(otpCode);
    setSuccessMsg('');
    setStep('reset');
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
      await authService.resetPassword(resetToken, newPassword);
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

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          {/* Back button (except on success) */}
          {step !== 'success' && (
            <button
              className="back-link"
              onClick={() => {
                if (step === 'email') navigate('/login');
                else if (step === 'otp') { setStep('email'); setError(''); setSuccessMsg(''); }
                else if (step === 'reset') { setStep('otp'); setError(''); }
              }}
            >
              ← Back
            </button>
          )}

          {/* Step indicators */}
          {step !== 'success' && (
            <div className="step-indicator">
              <div className={`step-dot ${stepIndex === 0 ? 'active' : stepIndex > 0 ? 'completed' : ''}`} />
              <div className={`step-dot ${stepIndex === 1 ? 'active' : stepIndex > 1 ? 'completed' : ''}`} />
              <div className={`step-dot ${stepIndex === 2 ? 'active' : stepIndex > 2 ? 'completed' : ''}`} />
            </div>
          )}

          {/* ========== STEP 1: EMAIL ========== */}
          {step === 'email' && (
            <>
              <div className="auth-logo">
                <div className="auth-logo-icon">🔑</div>
              </div>
              <h1 className="auth-title">Forgot Password?</h1>
              <p className="auth-subtitle">
                Enter your email and we'll send you a verification code
              </p>

              {error && (
                <div className="alert alert-error">
                  <span className="alert-icon">⚠</span>
                  {error}
                </div>
              )}

              <form onSubmit={handleSendOtp}>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="form-input-wrapper">
                    <span className="form-input-icon">✉</span>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="you@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-auth btn-auth-primary"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner" />
                      Sending...
                    </>
                  ) : (
                    'Send Verification Code'
                  )}
                </button>
              </form>

              <div className="auth-footer">
                Remember your password?{' '}
                <button className="form-link" onClick={() => navigate('/login')}>
                  Sign In
                </button>
              </div>
            </>
          )}

          {/* ========== STEP 2: OTP ========== */}
          {step === 'otp' && (
            <>
              <div className="auth-logo">
                <div className="auth-logo-icon">📧</div>
              </div>
              <h1 className="auth-title">Check Your Email</h1>
              <p className="auth-subtitle">
                We sent a 6-digit code to <strong style={{ color: 'rgba(255,255,255,0.8)' }}>{email}</strong>
              </p>

              {error && (
                <div className="alert alert-error">
                  <span className="alert-icon">⚠</span>
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="alert alert-success">
                  <span className="alert-icon">✓</span>
                  {successMsg}
                </div>
              )}

              <form onSubmit={handleVerifyOtp}>
                <div className="otp-input-group" onPaste={handleOtpPaste}>
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => { otpRefs.current[idx] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className="otp-input"
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      autoFocus={idx === 0}
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  className="btn-auth btn-auth-primary"
                  disabled={loading}
                >
                  Verify Code
                </button>
              </form>

              <div className="auth-footer">
                Didn't receive the code?{' '}
                <button className="form-link" onClick={handleResendOtp} disabled={loading}>
                  Resend
                </button>
              </div>
            </>
          )}

          {/* ========== STEP 3: RESET PASSWORD ========== */}
          {step === 'reset' && (
            <>
              <div className="auth-logo">
                <div className="auth-logo-icon">🔐</div>
              </div>
              <h1 className="auth-title">Reset Password</h1>
              <p className="auth-subtitle">Create a strong new password for your account</p>

              {error && (
                <div className="alert alert-error">
                  <span className="alert-icon">⚠</span>
                  {error}
                </div>
              )}

              <form onSubmit={handleResetPassword}>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <div className="form-input-wrapper">
                    <span className="form-input-icon">🔒</span>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      tabIndex={-1}
                    >
                      {showNewPassword ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <div className="form-input-wrapper">
                    <span className="form-input-icon">🔒</span>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>

                {/* Password strength hint */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                    {[1, 2, 3, 4].map((i) => {
                      const strength =
                        newPassword.length >= 12 && /[A-Z]/.test(newPassword) && /\d/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)
                          ? 4
                          : newPassword.length >= 8 && /[A-Z]/.test(newPassword) && /\d/.test(newPassword)
                          ? 3
                          : newPassword.length >= 8
                          ? 2
                          : newPassword.length > 0
                          ? 1
                          : 0;
                      const colors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#22c55e'];
                      return (
                        <div
                          key={i}
                          style={{
                            flex: 1,
                            height: '3px',
                            borderRadius: '2px',
                            background: i <= strength ? colors[strength] : 'rgba(255,255,255,0.1)',
                            transition: 'background 0.3s',
                          }}
                        />
                      );
                    })}
                  </div>
                  <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)' }}>
                    Use 8+ characters with uppercase, numbers & symbols
                  </p>
                </div>

                <button
                  type="submit"
                  className="btn-auth btn-auth-primary"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner" />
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
            <div style={{ textAlign: 'center' }}>
              <div className="success-check">✓</div>
              <h1 className="auth-title">Password Reset!</h1>
              <p className="auth-subtitle" style={{ marginBottom: '28px' }}>
                Your password has been successfully reset. You can now sign in with your new password.
              </p>
              <button
                className="btn-auth btn-auth-primary"
                onClick={() => navigate('/login')}
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
