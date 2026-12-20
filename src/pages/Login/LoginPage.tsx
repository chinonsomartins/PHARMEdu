
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UsersRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BrandMark from "../../components/BrandMark";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email address and password.");
      return;
    }

    // Temporary frontend demo behaviour. Replace with Cognito auth later.
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      navigate("/dashboard");
    }, 650);
  }

  function continueAsGuest() {
    navigate("/dashboard");
  }

  return (
    <main className="login-screen">

      {/* Animated background decorations */}
      <div className="ambient-cross ambient-cross--left" />
      <div className="ambient-cross ambient-cross--right" />
      <div className="ambient-cross ambient-cross--small" />

      {/* Back button - remains at the top left */}
      <button className="back-pill" onClick={() => navigate("/")}>
        <ArrowLeft size={21} strokeWidth={3} />
        <span>Back</span>
      </button>

      {/* Login content */}
      <div className="login-content page-enter">
        <BrandMark compact />

        <section className="login-card">
          <header className="login-heading">
            <h1>Welcome Back!</h1>
            <p>Sign in to continue your pharmacy training</p>
          </header>

          <form onSubmit={handleSubmit} className="login-form">
            <label className="input-shell">
              <Mail size={22} strokeWidth={2.5} aria-hidden="true" />
              <span className="sr-only">Email address</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email Address"
                autoComplete="email"
                required
              />
            </label>

            <label className="input-shell">
              <LockKeyhole size={22} strokeWidth={2.7} aria-hidden="true" />
              <span className="sr-only">Password</span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="visibility-button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
              </button>
            </label>

            {error && (
              <p className="form-error" role="alert">{error}</p>
            )}

            <button
              className="primary-button login-submit"
              type="submit"
              disabled={loading}
            >
              <span>{loading ? "Signing in..." : "Sign In"}</span>
              {!loading && <ArrowRight size={25} strokeWidth={3} />}
            </button>
          </form>

          <div className="or-divider">
            <span /> <b>or</b> <span />
          </div>

          <button
            className="secondary-button guest-button"
            onClick={continueAsGuest}
          >
            <UsersRound size={25} strokeWidth={2.8} />
            <span>Continue as Guest</span>
          </button>

          <button
            className="back-to-welcome"
            onClick={() => navigate("/")}
          >
            <ArrowLeft size={18} strokeWidth={3} />
            Back to Welcome
          </button>
        </section>
      </div>
    </main>
  );
}
