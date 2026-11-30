import { useState } from "react";

import {
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ListTodo,
  Target,
  ShieldCheck,
  Clock3,
  Check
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
    setShowPassword(false);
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
    <main className="auth-layout modern-auth-layout">

      {/* LEFT PANEL */}

      <section className="auth-hero modern-auth-hero">

        <div className="auth-decoration auth-circle-one" />
        <div className="auth-decoration auth-circle-two" />
        <div className="auth-decoration auth-circle-three" />

        {/* BRAND */}

        <div className="brand">


          <div>
            <h2>studytask.</h2>
            <p>Your personal study space</p>
          </div>

        </div>

        {/* HERO CONTENT */}

        <div className="modern-auth-content">

          <h1>
            Make room for
            <br />
            <span>great things.</span>
          </h1>

          <p className="auth-hero-description">
            A little more organised, a little less overwhelmed.
            Create your study routine and achieve your goals
            one task at a time.
          </p>

          {/* STUDY PLANNER ILLUSTRATION */}

          <div
            className="modern-auth-illustration"
            aria-hidden="true"
          >

            <div className="preview-planner">

              <div className="preview-planner-header">

                <div className="preview-planner-icon">
                  <ListTodo size={22} />
                </div>

                <div>
                  <h3>My study plan</h3>
                  <p>A productive day awaits.</p>
                </div>

                <span className="preview-menu">•••</span>

              </div>

              <div className="preview-divider" />

              <div className="preview-task">

                <div className="preview-check completed">
                  <Check size={13} />
                </div>

                <div className="preview-task-info">
                  <strong>Review lecture notes</strong>
                  <span>Learning</span>
                </div>

                <span className="preview-tag preview-green">
                  Done
                </span>

              </div>

              <div className="preview-task">

                <div className="preview-check completed">
                  <Check size={13} />
                </div>

                <div className="preview-task-info">
                  <strong>Complete assignment</strong>
                  <span>Coursework</span>
                </div>

                <span className="preview-tag preview-green">
                  Done
                </span>

              </div>

              <div className="preview-task">

                <div className="preview-check" />

                <div className="preview-task-info">
                  <strong>Prepare presentation</strong>
                  <span>Revision</span>
                </div>

                <span className="preview-tag preview-yellow">
                  To do
                </span>

              </div>

              <div className="preview-progress-heading">
                <span>Daily progress</span>
                <strong>67%</strong>
              </div>

              <div className="preview-progress-track">
                <div />
              </div>

              <p className="preview-progress-caption">
                Two small wins. Keep going!
              </p>

            </div>

            <div className="preview-achievement">

              <div className="achievement-icon">
                <Target size={22} />
              </div>

              <div>
                <strong>You're doing great!</strong>
                <p>Small steps, big progress.</p>
              </div>

            </div>

          </div>

          {/* FEATURE LABELS */}

          <div className="auth-feature-list">

            <div className="auth-feature">
              <CheckCircle2 size={16} />
              Stay organised
            </div>

            <div className="auth-feature">
              <Clock3 size={16} />
              Meet deadlines
            </div>

            <div className="auth-feature">
              <Target size={16} />
              Achieve goals
            </div>

          </div>

        </div>

        <div className="modern-auth-footer">
          Made for better study days.
        </div>

      </section>

      {/* RIGHT PANEL */}

      <section className="auth-form-section modern-auth-form-section">

        <div className="auth-form-container modern-auth-card">

          {/* LOGIN / REGISTER TABS */}

          <div className="auth-mode-tabs">

            <button
              type="button"
              className={!isRegister ? "auth-tab-active" : ""}
              onClick={() => {
                if (isRegister) switchMode();
              }}
              aria-pressed={!isRegister}
              disabled={loading}
            >
              Sign in
            </button>

            <button
              type="button"
              className={isRegister ? "auth-tab-active" : ""}
              onClick={() => {
                if (!isRegister) switchMode();
              }}
              aria-pressed={isRegister}
              disabled={loading}
            >
              Register
            </button>

          </div>

          {/* FORM HEADER */}

          <span className="form-label">
            YOUR STUDY JOURNEY
          </span>

          <h1>
            {isRegister
              ? "Let's get started."
              : "Welcome back!"}
          </h1>

          <p className="form-subtitle">
            {isRegister
              ? "Create your personal workspace and make studying a little easier."
              : "Ready for another productive day? Sign in to your study space."}
          </p>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="alert error-alert" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {message && (
            <div className="alert success-alert" role="status">
              <CheckCircle2 size={18} />
              <span>{message}</span>
            </div>
          )}

          {/* AUTHENTICATION FORM */}

          <form onSubmit={handleSubmit}>

            {isRegister && (

              <div className="form-group">

                <label htmlFor="fullName">
                  Full name
                </label>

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
                    disabled={loading}
                    required
                  />

                </div>

              </div>

            )}

            <div className="form-group">

              <label htmlFor="email">
                Email address
              </label>

              <div className="input-wrapper">

                <Mail size={19} />

                <input
                  id="email"
                  type="email"
                  placeholder="yasmine@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  disabled={loading}
                  required
                />

              </div>

            </div>

            <div className="form-group">

              <label htmlFor="password">
                Password
              </label>

              <div className="input-wrapper">

                <LockKeyhole size={19} />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    isRegister
                      ? "Create your password"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={6}
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                >

                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}

                </button>

              </div>

              {isRegister && (
                <p className="password-hint">
                  Use at least 6 characters.
                </p>
              )}

            </div>

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              className="submit-btn modern-auth-submit"
              disabled={loading}
            >

              {loading ? (

                <>
                  <LoaderCircle
                    className="spinner"
                    size={19}
                  />

                  Please wait...
                </>

              ) : (

                <>
                  {isRegister
                    ? "Create my workspace"
                    : "Sign in to workspace"}

                  <ArrowRight size={19} />
                </>

              )}

            </button>

          </form>

          {/* SWITCH AUTHENTICATION MODE */}

          <div className="switch-mode">

            {isRegister
              ? "Already have an account?"
              : "New to StudyTask?"}

            <button
              type="button"
              onClick={switchMode}
              disabled={loading}
            >
              {isRegister
                ? "Sign in"
                : "Create an account"}
            </button>

          </div>

          {/* SECURITY FOOTER */}

          <div className="form-footer modern-security-footer">

            <ShieldCheck size={17} />

            <span>
              Secure authentication · Powered by Supabase
            </span>

          </div>

        </div>

        <div className="auth-bottom-caption">
          StudyTask © 2026 · Your academic companion
        </div>

      </section>

    </main>
  );
}