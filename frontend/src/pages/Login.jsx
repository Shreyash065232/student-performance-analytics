import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "../hooks/useAuth.jsx";
import { errorMessage } from "../services/api";
import Field from "../components/Field";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setBusy(true);
    try {
      await login(username.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between bg-board p-8 text-chalk sm:p-12">
        <p className="flex items-center gap-2.5 font-display text-xl font-bold">
          <GraduationCap className="h-8 w-8" aria-hidden="true" /> Class Compass
        </p>
        <div className="my-10 max-w-md">
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
            See who needs help before the exam does.
          </h1>
          <p className="mt-4 text-lg text-chalk/80">
            Add attendance and marks. The system predicts who may fail and tells you why, in plain English.
          </p>
        </div>
        <p className="text-sm text-chalk/60">
          Demo data is synthetic. No real students are shown.
        </p>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={handleSubmit} className="w-full max-w-sm" noValidate>
          <h2 className="text-2xl font-bold">Log in</h2>
          <p className="mb-6 mt-1 text-ink-soft">Use your teacher or admin account.</p>

          {error && (
            <p className="mb-4 rounded-lg bg-high-tint p-3 text-sm font-medium text-high" role="alert">
              {error}
            </p>
          )}

          <div className="space-y-4">
            <Field label="Username" name="username">
              <input id="username" className="input" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
            </Field>
            <Field label="Password" name="password">
              <input id="password" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </div>

          <button type="submit" className="btn btn-primary mt-6 w-full py-2.5" disabled={busy}>
            {busy ? "Logging in..." : "Log in"}
          </button>

          <div className="mt-6 rounded-lg bg-brand-tint p-3 text-sm">
            <p className="font-semibold">First time here?</p>
            <p className="text-ink-soft">
              Username <code className="font-semibold text-ink">admin</code>, password{" "}
              <code className="font-semibold text-ink">admin123</code>. Change it later in Settings.
            </p>
          </div>
        </form>
      </section>
    </div>
  );
}
