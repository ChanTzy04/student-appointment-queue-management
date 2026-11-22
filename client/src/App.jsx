import React from "react";
import { useState } from "react";
import AppointmentsPage from "./components/AppointmentsPage.jsx";
import LoginPage from "./components/LoginPage.jsx";

export default function App() {
  const [identity, setIdentity] = useState(null);

  const initialRole = new URLSearchParams(window.location.search).get("role") === "staff" ? "staff" : "student";
  if (!identity) return <LoginPage initialRole={initialRole} onLogin={setIdentity} />;
  return <AppointmentsPage user={identity} onSignOut={() => setIdentity(null)} />;
}
