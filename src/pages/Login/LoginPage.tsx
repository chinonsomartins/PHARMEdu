
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import BrandMark from "../../components/BrandMark";

import {
  mockSignIn,
    mockSignUp,
  mockGuestLogin,
  type MockUser,
} from "../../mocks/auth.mock";

type AuthMode = "signin" | "signup";
export default function LoginPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>("signin");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function finishLogin(user: MockUser) {
    // Temporary mock session. No real backend connection yet.
    sessionStorage.setItem("pharmedu_user", JSON.stringify(user));
    navigate("/dashboard");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (mode === "signup") {
      if (!fullName.trim()) {
        setError("Please enter your full name.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Your passwords do not match.");
        return;
      }

      if (password.length < 8) {
        setError("Your password must contain at least 8 characters.");
        return;
      }
    }

    setLoading(true);

    try {
      const user =
        mode === "signin"
          ? await mockSignIn(email, password)
          : await mockSignUp(fullName, email, password);

      await finishLogin(user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function continueAsGuest() {
    setError("");
    setLoading(true);

    try {
      const user = await mockGuestLogin();
      await finishLogin(user);
    } catch {
      setError("Unable to continue as guest. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <main className="login-screen">
      {/* Background decorations */}
      <div className="login-decorations" aria-hidden="true">
        <span className="login-circle login-circle--top" />
        <span className="login-circle login-circle--bottom" />

        <span className="ambient-cross ambient-cross--left" />
        <span className="ambient-cross ambient-cross--right" />
        <span className="ambient-cross ambient-cross--small" />
      </div>

      {/* Back button */}
      <button
        className="back-pill"
        onClick={() => navigate("/")}
        type="button"
      >
        <ArrowLeft size={21} strokeWidth={3} />
        <span>Back</span>
      </button>

      <div className="login-content page-enter">

        <BrandMark compact />

        <section className="login-card">

          <header className="login-heading">
            <h1>
              {mode === "signin"
                ? "Welcome Back!"
                : "Create Account"}
            </h1>

            <p>
              {mode === "signin"
                ? "Sign in to continue your pharmacy training"
                : "Join PharmEdu and start your pharmacy training"}
            </p>
          </header>

          {/* Authentication tabs */}
          <div className="auth-tabs">

            <button
              type="button"
              className={`auth-tab ${mode === "signin" ? "active" : ""
                }`}
              onClick={() => changeMode("signin")}
            >
              Sign In
            </button>

            <button
              type="button"
              className={`auth-tab ${mode === "signup" ? "active" : ""
                }`}
              onClick={() => changeMode("signup")}
            >
              Sign Up
            </button>

          </div>

          {/* Authentication form */}
          <form onSubmit={handleSubmit} className="login-form">

            {mode === "signup" && (
              <label className="input-shell">
                <UserRound
                  size={22}
                  strokeWidth={2.5}
                  aria-hidden="true"
                />

                <input
                  type="text"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(event.target.value)
                  }
                  placeholder="Full Name"
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label className="input-shell">
              <Mail
                size={22}
                strokeWidth={2.5}
                aria-hidden="true"
              />

              <input
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="Email Address"
                autoComplete="email"
                required
              />
            </label>

            <label className="input-shell">
              <LockKeyhole
                size={22}
                strokeWidth={2.7}
                aria-hidden="true"
              />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Password"
                autoComplete={
                  mode === "signin"
                    ? "current-password"
                    : "new-password"
                }
                required
              />

              <button
                type="button"
                className="visibility-button"
                onClick={() =>
                  setShowPassword((current) => !current)
                }
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword
                  ? <EyeOff size={21} />
                  : <Eye size={21} />}
              </button>
            </label>

            {mode === "signup" && (
              <label className="input-shell">
                <LockKeyhole
                  size={22}
                  strokeWidth={2.7}
                  aria-hidden="true"
                />

                <input
                  type={
                    showConfirmPassword ? "text" : "password"
                  }
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Confirm Password"
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="visibility-button"
                  onClick={() =>
                    setShowConfirmPassword((current) => !current)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >
                  {showConfirmPassword
                    ? <EyeOff size={21} />
                    : <Eye size={21} />}
                </button>
              </label>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="primary-button login-submit"
              type="submit"
              disabled={loading}
            >
              <span>
                {loading
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
              </span>

              {!loading && (
                <ArrowRight size={25} strokeWidth={3} />
              )}
            </button>

          </form>

          {/* Guest access */}
          <div className="or-divider">
            <span />
            <b>or</b>
            <span />
          </div>

          <button
            className="secondary-button guest-button"
            onClick={continueAsGuest}
            type="button"
            disabled={loading}
          >
            <UsersRound size={23} strokeWidth={2.8} />

            <span>Continue as Guest</span>
          </button>

          <button
            className="back-to-welcome"
            onClick={() => navigate("/")}
            type="button"
          >
            <ArrowLeft size={18} strokeWidth={3} />
            Back to Welcome
          </button>

        </section>
      </div>
    </main>
  );
}
