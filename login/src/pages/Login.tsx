import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GraduationCap, ArrowRight, ArrowLeft, Eye, EyeOff } from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleEmailNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email or username");
      return;
    }
    setError("");
    setStep(2);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Please enter your password");
      return;
    }
    setError("");
    // Login logic placeholder
    console.log("Login:", { email, password });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden items-center justify-center p-12">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full border border-primary-foreground/30" />
          <div className="absolute bottom-32 right-16 w-96 h-96 rounded-full border border-primary-foreground/20" />
          <div className="absolute top-1/2 left-1/3 w-48 h-48 rounded-full border border-primary-foreground/15" />
        </div>
        <div className="relative z-10 max-w-lg animate-fade-in">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center">
              <GraduationCap className="w-8 h-8 text-accent-foreground" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-primary-foreground tracking-tight">
                UniVerse
              </h1>
              <p className="text-primary-foreground/60 text-sm font-medium tracking-widest uppercase">
                Management System
              </p>
            </div>
          </div>
          <h2 className="text-4xl font-semibold text-primary-foreground leading-tight mb-6">
            Empowering Education,<br />
            <span className="text-accent">One Click</span> at a Time.
          </h2>
          <p className="text-primary-foreground/70 text-lg leading-relaxed">
            Streamline your university operations with our comprehensive management platform designed for administrators, faculty, and students.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10 justify-center">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center">
              <GraduationCap className="w-7 h-7 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
              UniVerse
            </span>
          </div>

          <div className="animate-slide-up">
            <div className="mb-8">
              <h3 className="text-2xl font-semibold text-foreground mb-2">
                {step === 1 ? "Welcome back" : "Enter your password"}
              </h3>
              <p className="text-muted-foreground">
                {step === 1
                  ? "Sign in to access your university portal"
                  : (
                    <span className="flex items-center gap-2">
                      Signing in as{" "}
                      <span className="font-medium text-foreground">{email}</span>
                    </span>
                  )}
              </p>
            </div>

            {/* Step Indicator */}
            <div className="flex gap-2 mb-8">
              <div className={`h-1 flex-1 rounded-full transition-colors duration-300 ${step >= 1 ? "bg-accent" : "bg-border"}`} />
              <div className={`h-1 flex-1 rounded-full transition-colors duration-300 ${step >= 2 ? "bg-accent" : "bg-border"}`} />
            </div>

            {step === 1 ? (
              <form onSubmit={handleEmailNext} className="space-y-5" key="step1">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-foreground">
                    Email or Username
                  </Label>
                  <Input
                    id="email"
                    type="text"
                    placeholder="Enter your email or username"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(""); }}
                    className="h-12 text-base bg-card border-border focus:border-accent focus:ring-accent/20 transition-all"
                    autoFocus
                  />
                </div>
                {error && (
                  <p className="text-destructive text-sm animate-fade-in">{error}</p>
                )}
                <Button type="submit" className="w-full h-12 text-base font-medium gap-2 bg-primary text-primary-foreground hover:bg-primary/90 transition-all">
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-5" key="step2">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-foreground">
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(""); }}
                      className="h-12 text-base pr-12 bg-card border-border focus:border-accent focus:ring-accent/20 transition-all"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                {error && (
                  <p className="text-destructive text-sm animate-fade-in">{error}</p>
                )}
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/forgot-password")}
                    className="text-sm text-accent hover:text-accent/80 font-medium transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <Button type="submit" className="w-full h-12 text-base font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all">
                  Sign In
                </Button>
                <button
                  type="button"
                  onClick={() => { setStep(1); setError(""); setPassword(""); }}
                  className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mt-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Use a different account
                </button>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-12">
            © 2026 UniVerse. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
