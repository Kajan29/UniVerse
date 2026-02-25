import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const userTypes = [
  { value: 'User', label: 'User', icon: '🎓', desc: 'Student & Club Members' },
  { value: 'Admin', label: 'Admin', icon: '🛡️', desc: 'System administration' },
];

function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState('User');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(identifier.trim(), password, userType);
      if (user.isFirstLogin) {
        navigate('/change-password');
      } else if (user.userType === 'Admin' || user.role === 'admin' || user.role === 'superadmin') {
        navigate('/admin/dashboard');
      } else {
        // User roles: NormalStudent, MediaClub, SportsClub, EventManagement
        switch (user.role) {
          case 'MediaClub':
            navigate('/media-club/dashboard');
            break;
          case 'SportsClub':
            navigate('/sports-club/dashboard');
            break;
          case 'EventManagement':
            navigate('/event-management/dashboard');
            break;
          default:
            navigate('/dashboard');
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Login failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          {/* Logo */}
          <div className="auth-logo">
            <div className="auth-logo-icon">🎓</div>
          </div>
          <h1 className="auth-title">Welcome to UniVerse</h1>
          <p className="auth-subtitle">Sign in to your university portal</p>

          {/* User Type Selector */}
          <div className="user-type-selector">
            {userTypes.map((type) => (
              <button
                key={type.value}
                type="button"
                className={`user-type-btn ${userType === type.value ? 'active' : ''}`}
                onClick={() => setUserType(type.value)}
              >
                <span className="user-type-icon">{type.icon}</span>
                <span className="user-type-label">{type.label}</span>
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="alert alert-error">
              <span className="alert-icon">⚠</span>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email or Username */}
            <div className="form-group">
              <label className="form-label">Email or Username</label>
              <div className="form-input-wrapper">
                <span className="form-input-icon">✉</span>
                <input
                  type="text"
                  className="form-input"
                  placeholder="you@university.edu or username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="form-input-wrapper">
                <span className="form-input-icon">🔒</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {/* Remember / Forgot */}
            <div className="form-row">
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
              <button
                type="button"
                className="form-link"
                onClick={() => navigate('/forgot-password')}
              >
                Forgot password?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn-auth btn-auth-primary"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Signing in...
                </>
              ) : (
                `Sign In as ${userType}`
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="auth-footer">
            UniVerse &copy; {new Date().getFullYear()} &mdash; University Management System
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
