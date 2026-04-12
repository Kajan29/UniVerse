import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, ArrowRight, ArrowLeft, Eye, EyeOff, Mail, Lock, AlertCircle, Loader2, Home } from 'lucide-react';
import { isValidEmail } from '../utils/helpers';
import { getTeamDashboardPath } from '../utils/teamDashboard';

function Login() {
  const [step, setStep] = useState<1 | 2>(1);
  const [identifier, setIdentifier] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [heroAnimated, setHeroAnimated] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Preload the hero image so the login screen can fade in smoothly without layout shift.
    const img = new Image();
    img.onload = () => setImageLoaded(true);
    img.src = '/images/login.jpg';

    const heroTimer = window.setTimeout(() => setHeroAnimated(true), 80);
    return () => window.clearTimeout(heroTimer);
  }, []);

  const validateEmail = (value: string) => {
    const trimmedValue = value.trim();

    // The first step blocks empty or malformed identifiers before the password step is shown.
    if (!trimmedValue) {
      return 'Please enter your email address';
    }

    if (!isValidEmail(trimmedValue)) {
      return 'Please enter a valid email address';
    }

    return '';
  };

  const handleEmailNext = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedIdentifier = identifier.trim();
    const validationError = validateEmail(trimmedIdentifier);

    if (validationError) {
      setEmailTouched(true);
      setEmailError(validationError);
      setError('');
      return;
    }

    setIdentifier(trimmedIdentifier);
    setEmailError('');
    setError('');
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Password validation happens locally before the API call, so users get immediate feedback.
    if (!password.trim()) {
      setError('Please enter your password');
      return;
    }

    setLoading(true);
    try {
      const user = await login(identifier.trim(), password);
      // Route the user based on the backend role payload returned by the login response.
      if (user.userType === 'Admin' || user.role === 'admin' || user.role === 'superadmin') {
        navigate('/admin/dashboard');
      } else {
        // Team leadership takes priority over the generic student dashboard.
        const teamDashboardPath = getTeamDashboardPath(user.teamRole);
        if (teamDashboardPath) {
          navigate(teamDashboardPath);
          return;
        }

        // Club leadership is resolved from the membership list so media/sports leaders land in the right area.
        const memberships = user.clubMemberships || [];
        const hasMediaLeadership = memberships.some((m) => {
          const club = (m.clubType || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
          const position = (m.position || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
          const isLeader = m.isLeadership || ['president', 'vicepresident', 'secretary', 'treasurer'].includes(position);
          return club === 'mediaclub' && isLeader;
        });
        const hasSportsLeadership = memberships.some((m) => {
          const club = (m.clubType || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
          const position = (m.position || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
          const isLeader = m.isLeadership || ['president', 'vicepresident', 'secretary', 'treasurer'].includes(position);
          return club === 'sportsclub' && isLeader;
        });

        if (hasMediaLeadership) {
          navigate('/media');
        } else if (hasSportsLeadership) {
          navigate('/sports-manage');
        } else {
          // Everyone else goes to the standard student dashboard.
          navigate('/dashboard');
        }
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
      const msg = status === 401
        ? 'Invalid email or password. Please try again.'
        : apiMessage || err.message || 'Login failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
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
        
        {/* Gradient Overlay with Animation - Enhanced for Campus Photo */}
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
            Empowering Education,<br />
            <span className="text-primary">One Click</span> at a Time.
          </h2>

          <p className="hidden 2xl:block text-white/75 text-lg leading-relaxed mb-10 animate-fade-in" style={{animationDelay: '0.6s'}}>
            Streamline your university operations with our comprehensive management platform designed for administrators, faculty, and students.
          </p>

          {/* Features - Staggered animation */}
          <div className="hidden 2xl:block space-y-4">
            {[
              { icon: '📚', text: 'Complete Student Management', delay: '0.8s' },
              { icon: '📊', text: 'Real-time Analytics & Reports', delay: '1s' },
              { icon: '🔐', text: 'Secure Role-based Access', delay: '1.2s' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-white/70 animate-fade-in" style={{animationDelay: item.delay}}>
                <span className="text-xl">{item.icon}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex flex-col p-6 sm:p-12 bg-slate-50 dark:bg-slate-900 lg:rounded-3xl lg:border lg:border-slate-200/70 lg:dark:border-slate-800 lg:shadow-2xl">
        {/* Back to Home Button */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-primary transition-colors mb-6 w-fit"
        >
          <Home className="w-4 h-4" />
          Back to Home
        </Link>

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
                {step === 1 ? 'Welcome back' : 'Enter your password'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                {step === 1 ? (
                  'Sign in to access your university portal'
                ) : (
                  <span className="flex items-center gap-2">
                    Signing in as <span className="font-medium text-slate-700 dark:text-slate-200">{identifier}</span>
                  </span>
                )}
              </p>
            </div>

            {/* Step Indicator */}
            <div className="flex gap-2 mb-8">
              <div className={`h-1 flex-1 rounded-full transition-all duration-300 ${step >= 1 ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700'}`} />
              <div className={`h-1 flex-1 rounded-full transition-all duration-300 ${step >= 2 ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700'}`} />
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleEmailNext} className="space-y-6">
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
                      value={identifier}
                      onChange={(e) => {
                        const value = e.target.value;
                        setIdentifier(value);
                        setError('');

                        if (!emailTouched) {
                          setEmailError('');
                          return;
                        }

                        setEmailError(validateEmail(value));
                      }}
                      onBlur={() => {
                        setEmailTouched(true);
                        setEmailError(validateEmail(identifier));
                      }}
                      className={`w-full h-12 pl-12 pr-4 rounded-xl bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all ${emailError ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-red-700 dark:focus:border-red-600' : 'border-slate-200 dark:border-slate-700 focus:border-primary focus:ring-2 focus:ring-primary/20'}`}
                      autoFocus
                      autoComplete="username"
                    />
                  </div>
                  {emailError && (
                    <p className="text-sm text-red-600 dark:text-red-400">{emailError}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 bg-primary hover:bg-primary-dark"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(''); }}
                      className="w-full h-12 pl-12 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      autoFocus
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Remember & Forgot */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20 accent-primary"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate('/forgot-password')}
                    className="text-sm text-primary hover:text-primary-dark font-medium transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-primary hover:bg-primary-dark"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => { setStep(1); setError(''); setPassword(''); }}
                  className="w-full flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Use a different account
                </button>
              </form>
            )}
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

export default Login;
