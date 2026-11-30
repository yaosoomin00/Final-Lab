
import { useState } from "react";
import {
  ClipboardCheck,
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  CalendarDays,
  ListTodo,
  GraduationCap
} from "lucide-react";
import { supabase } from "../supabase";

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const switchMode = () => {
    setIsRegister(!isRegister);
    setError("");
    setMessage("");
    setPassword("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (isRegister && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim()
            }
          }
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            "Account registration submitted. Please check your email."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">

      {/* LEFT PANEL */}
      <section className="auth-hero">

        <div className="brand">
          <div className="brand-icon">
            <ClipboardCheck size={25} />
          </div>
          <div>
            <h2>studytask.</h2>
            <p>Student productivity workspace</p>
          </div>
        </div>

        <div className="hero-content">

          <div className="hero-illustration">
            <div className="floating-icon calendar-icon">
              <CalendarDays size={26} />
            </div>

            <div className="illustration-card">
              <div className="illustration-heading">
                <ListTodo size={23} />
                <strong>My Study Plan</strong>
              </div>

              <div className="illustration-task">
                <CheckCircle2 />
                <div className="fake-line"></div>
              </div>

              <div className="illustration-task">
                <CheckCircle2 />
                <div className="fake-line short"></div>
              </div>

              <div className="illustration-task">
                <div className="fake-checkbox"></div>
                <div className="fake-line"></div>
              </div>

              <div className="illustration-progress">
                <span></span>
              </div>
            </div>

            <div className="floating-icon graduate-icon">
              <GraduationCap size={30} />
            </div>
          </div>

          <span className="hero-label">
            YOUR ACADEMIC COMPANION
          </span>

          <h1>
            Small tasks.
            <br />
            Big achievements.
          </h1>

          <p>
            Organise your assignments, track your progress
            and make every study day more productive.
          </p>
        </div>

        <div className="hero-footer">
          SSE3308 · Universiti Putra Malaysia
        </div>

      </section>

      {/* RIGHT PANEL */}
      <section className="auth-form-section">

        <div className="auth-form-container">

          <span className="form-label">
            STUDENT WORKSPACE
          </span>

          <h1>
            {isRegister ? "Create your account" : "Welcome back!"}
          </h1>

          <p className="form-subtitle">
            {isRegister
              ? "Start your journey towards better productivity."
              : "Sign in to manage your tasks and stay organised."}
          </p>

          {error && (
            <div className="alert error-alert" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="alert success-alert" role="status">
              <CheckCircle2 size={18} />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {isRegister && (
              <div className="form-group">
                <label htmlFor="fullName">Full name</label>

                <div className="input-wrapper">
                  <UserRound size={19} />

                  <input
                    id="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete="name"
                    maxLength={100}
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email address</label>

              <div className="input-wrapper">
                <Mail size={19} />

                <input
                  id="email"
                  type="email"
                  placeholder="student@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="spinner" size={19} />
                  Please wait...
                </>
              ) : (
                <>
                  {isRegister ? "Create account" : "Sign in"}
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          <div className="switch-mode">
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={switchMode}
              disabled={loading}
            >
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </div>

          <div className="form-footer">
            Secure student workspace · Powered by Supabase
          </div>

        </div>
      </section>
    </main>
  );
}
