import React, { useState } from "react";
import { API_ORIGIN, resolveIdentity } from "../api.js";
import logo from "../parsu-logo.png";

export default function LoginPage({ initialRole, onLogin }) {
  const [role, setRole] = useState(initialRole);
  const [identity, setIdentity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const account = await resolveIdentity({ role, id: identity.trim() });
      onLogin(account);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="login-page">
    <section className="login-card" aria-labelledby="login-heading">
      <div className="login-brand">
        <img alt="Partido State University logo" src={logo} />
        <h1 id="login-heading">PARTIDO STATE UNIVERSITY</h1>
        <p className="muted">University Student Appointment and Queue Management System</p>
      </div>
      <div className="login-tabs" role="tablist" aria-label="Account type">
        {["student", "staff"].map((item) => <button
          key={item}
          id={`login-tab-${item}`}
          className={role === item ? "login-tab is-active" : "login-tab"}
          type="button"
          role="tab"
          aria-selected={role === item}
          aria-controls="login-panel"
          onClick={() => { setRole(item); setIdentity(""); setError(""); }}
        >{item === "student" ? "Student" : "Staff"}</button>)}
      </div>
      <form key={role} id="login-panel" role="tabpanel" onSubmit={handleSubmit} aria-labelledby={`login-tab-${role}`}>
        <label className="login-field" htmlFor="login-id">
          {role === "student" ? "Student number" : "Staff number"}
          <input
            id="login-id"
            autoComplete="username"
            value={identity}
            onChange={(event) => setIdentity(event.target.value)}
            placeholder={role === "student" ? "e.g., 2023-0001" : "e.g., ST002"}
            required
          />
          <small className="login-hint">{role === "student" ? "Example: 2023-0001" : "Example: ST002"}</small>
        </label>
        <label className="login-field" htmlFor="login-password">
          Password (not verified)
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="button button-primary login-submit" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : `Sign in as ${role === "student" ? "Student" : "Staff"}`}
        </button>
      </form>
      <div className="login-prototype-links">
        <a href={`${API_ORIGIN}/prototype/student/index.html`}>Student portal preview</a>
        <a href={`${API_ORIGIN}/prototype/staff/index.html`}>Staff portal preview</a>
      </div>
    </section>
    <footer className="login-footer">PARTIDO STATE UNIVERSITY · Student Services Portal</footer>
  </main>;
}
