"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { admin } from "@/infrastructure/admin";
import { setEditorHint } from "@/shared/cookies";
import { Mark } from "@/presentation/admin/icons";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await admin.login(email, password);
      setEditorHint();
      // Back to where the editor was going; otherwise straight to the site in edit mode.
      const next = params.get("next") ?? "";
      const safe = /^\/(admin|ar\/edit|en\/edit|fr\/edit)(\/|$|\?)/.test(next) && !next.startsWith("//");
      window.location.assign(safe && next !== "/admin" ? next : "/ar/edit");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  };

  return (
    <form className="ad-card ad-login-card ad-form" onSubmit={submit}>
      <div className="ad-brand">
        <Mark />
        <span>
          <strong>LADEE</strong>
          <span>Dashboard</span>
        </span>
      </div>
      <div>
        <h1>Sign in</h1>
        <p>You will see the website and can click any text to change it.</p>
      </div>
      {error && <div className="ad-error" role="alert">{error}</div>}
      <label className="ad-field">
        <span>Email</span>
        <input className="ad-input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="ad-field">
        <span>Password</span>
        <div style={{ position: "relative" }}>
          <input className="ad-input" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingInlineEnd: 64 }} />
          <button type="button" className="ad-btn ghost small" onClick={() => setShow((s) => !s)} style={{ position: "absolute", insetInlineEnd: 4, top: 3 }}>
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </label>
      <button className="ad-btn primary" type="submit" disabled={busy} style={{ height: 46 }}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="ad-login">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
