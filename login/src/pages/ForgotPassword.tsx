import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GraduationCap, ArrowLeft, Mail, CheckCircle } from "lucide-react";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }
    setError("");
    setSubmitted(true);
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
            Don't Worry,<br />
            <span className="text-accent">We've Got</span> You Covered.
          </h2>
          <p className="text-primary-foreground/70 text-lg leading-relaxed">
            Reset your password in just a few steps and get back to managing your university experience seamlessly.
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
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
            {!submitted ? (
              <>
                <div className="mb-8">
                  <h3 className="text-2xl font-semibold text-foreground mb-2">Reset password</h3>
                  <p className="text-muted-foreground">
                    Enter your email address and we'll send you a link to reset your password.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium text-foreground">
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@university.edu"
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
                    <Mail className="w-4 h-4" />
                    Send Reset Link
                  </Button>
                </form>

                <button
                  onClick={() => navigate("/")}
                  className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mt-5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to sign in
                </button>
              </>
            ) : (
              <div className="text-center animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-accent/15 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-8 h-8 text-accent" />
                </div>
                <h3 className="text-2xl font-semibold text-foreground mb-2">Check your email</h3>
                <p className="text-muted-foreground text-sm mb-6">
                  We've sent a password reset link to<br />
                  <span className="font-medium text-foreground">{email}</span>
                </p>
                <Button
                  onClick={() => navigate("/")}
                  className="w-full h-12 text-base font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Back to Sign In
                </Button>
              </div>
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

export default ForgotPassword;
