import { FormEvent, useState } from "react";
import { ArrowRight, Loader2, LockKeyhole, Sparkles } from "lucide-react";
import { login, type Session } from "../services/videoApi";

type LoginScreenProps = {
  onLogin: (session: Session) => void;
};

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("123456");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      onLogin(await login(username.trim(), password));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-story">
        <a className="brand" href="/" aria-label="Shadow Learn home">
          <span className="brand__mark">S</span><span>shadow</span>
        </a>
        <div className="login-story__content">
          <span className="eyebrow"><Sparkles size={14} />10 minutes a day</span>
          <h1>Turn screen time into speaking time.</h1>
          <p>Children learn from videos they already enjoy, one clear sentence at a time.</p>
          <div className="login-proof">
            <strong>Built for real family routines</strong>
            <span>Short lessons · Visible progress · No new curriculum to manage</span>
          </div>
        </div>
      </section>
      <section className="login-panel">
        <form className="login-card" onSubmit={handleSubmit}>
          <span className="login-card__icon"><LockKeyhole size={21} /></span>
          <h2>Welcome back</h2>
          <p>Sign in to continue your child's learning plan.</p>
          <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error ? <div className="login-error">{error}</div> : null}
          <button type="submit" disabled={loading || !username.trim() || !password}>
            {loading ? <Loader2 className="spin" size={18} /> : <ArrowRight size={18} />}
            {loading ? "Signing in" : "Enter learning studio"}
          </button>
          <small>Demo account: admin / 123456</small>
        </form>
      </section>
    </main>
  );
}
