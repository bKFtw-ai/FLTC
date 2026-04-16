import { useState } from "react";
import { supabase } from "../supabase";
import { Button, Card, Field } from "./ui.jsx";

export function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState("info");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setMessageTone("info");

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });

        if (error) throw error;
        setMessage("Account created. If email confirmation is enabled, confirm your email, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setMessageTone("error");
      setMessage(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Card className="auth-card">
        <div className="eyebrow">Front Line TC</div>
        <h1>{mode === "login" ? "Sign in" : "Create account"}</h1>
        <p className="muted">Login for staff and members. Staff accounts can manage members, waivers, and bookings.</p>

        <div className="segmented" aria-label="Authentication mode">
          <Button active={mode === "login"} onClick={() => setMode("login")}>
            Login
          </Button>
          <Button active={mode === "signup"} onClick={() => setMode("signup")}>
            Sign Up
          </Button>
        </div>

        <form className="form-stack" onSubmit={onSubmit}>
          {mode === "signup" && (
            <Field label="Full name">
              <input required value={fullName} onChange={(event) => setFullName(event.target.value)} />
            </Field>
          )}

          <Field label="Email">
            <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </Field>

          <Field label="Password">
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>

          <Button active disabled={loading} type="submit">
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </Button>
        </form>

        {message && <div className={`notice notice--${messageTone}`}>{message}</div>}
      </Card>
    </main>
  );
}
