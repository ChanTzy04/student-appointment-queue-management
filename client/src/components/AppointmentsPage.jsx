import React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { API_ORIGIN, cancelAppointment, confirmAppointment, deleteAppointment, getAppointments } from "../api.js";
import AppointmentTable from "./AppointmentTable.jsx";
import BookingForm from "./BookingForm.jsx";

export default function AppointmentsPage({ user, onSignOut }) {
  const [appointments, setAppointments] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [showBooking, setShowBooking] = useState(() => new URLSearchParams(window.location.search).get("book") === "1");
  const [bookingNotice, setBookingNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await getAppointments();
      setAppointments(user.role === "student" ? rows.filter((appointment) => appointment.student_id === user.student_id) : rows);
    }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return appointments;
    return appointments.filter((a) => [a.appointment_id, a.student_name, a.student_no, a.service_name, a.office_name, a.status, a.queue_number]
      .some((field) => String(field ?? "").toLowerCase().includes(needle)));
  }, [appointments, query]);

  async function handleDelete(id) {
    setBusyId(id);
    setError("");
    try {
      await deleteAppointment(id);
      setAppointments((current) => current.filter((a) => a.appointment_id !== id));
    } catch (err) {
      setError(err.message);
    } finally { setBusyId(null); }
  }

  async function handleCancel(appointment) {
    setBusyId(appointment.appointment_id);
    setError("");
    try {
      await cancelAppointment(appointment);
      setAppointments((current) => current.map((a) => a.appointment_id === appointment.appointment_id ? { ...a, status: "cancelled" } : a));
    } catch (err) {
      setError(err.message);
    } finally { setBusyId(null); }
  }

  async function handleConfirm(appointment) {
    setBusyId(appointment.appointment_id);
    setError("");
    try {
      const confirmed = await confirmAppointment(appointment.appointment_id, user.staff_id);
      setAppointments((current) => current.map((a) => a.appointment_id === appointment.appointment_id ? { ...a, ...confirmed } : a));
      setBookingNotice(`Appointment A${String(appointment.appointment_id).padStart(3, "0")} confirmed. Queue number #${confirmed.queue_number} assigned.`);
    } catch (err) {
      setError(err.message);
    } finally { setBusyId(null); }
  }

  async function handleBooked(created) {
    setShowBooking(false);
    setBookingNotice(`Request A${String(created.appointment_id).padStart(3, "0")} submitted. Its status is pending staff review.`);
    await load();
  }

  const pending = appointments.filter((a) => a.status === "pending").length;
  const activeQueues = appointments.filter((a) => a.status === "confirmed" || a.status === "serving").length;
  const nextSchedule = appointments.filter((a) => a.status === "confirmed" || a.status === "serving").map((a) => a.schedule_date).sort()[0];

  return <>
    <header className="site-header">
      <a className="brand" href="#top" aria-label="PARSU Student Services home"><span className="brand-mark">P</span><span><strong>PARSU</strong><small>STUDENT SERVICES</small></span></a>
      <nav aria-label="Primary navigation"><a href="#appointments" aria-current="page">Appointments</a><a href="#queue">Queue status</a><a href={`${API_ORIGIN}/prototype/student/index.html`}>Student portal</a><a href={`${API_ORIGIN}/prototype/staff/index.html`}>Staff portal</a></nav>
      <div className="account">
        <div className="profile">{user.full_name}<span>{user.role === "student" ? "Student account" : "Staff account"}</span></div>
        <button className="sign-out-button" type="button" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
    <main id="top" className="container">
      <div className="page-heading"><div><p className="eyebrow">{user.role === "staff" ? "STAFF DASHBOARD" : "STUDENT DASHBOARD"}</p><h1>{user.role === "staff" ? "Appointments" : "My appointments"}</h1><p className="muted">{user.role === "staff" ? "Review live appointment requests." : "Track appointment requests from submission through completion."}</p></div><button className="button button-primary" type="button" onClick={() => { setShowBooking((value) => !value); setBookingNotice(""); }}>{showBooking ? "Close booking form" : "+ Book a service"}</button></div>
      {bookingNotice && <div className="success-message" role="status">{bookingNotice}</div>}
      {showBooking && <BookingForm user={user} onCancel={() => setShowBooking(false)} onBooked={handleBooked} />}
      <section className="summary-grid" aria-label="Appointment summary">
        <div className="summary-card"><span>TOTAL APPOINTMENTS</span><strong>{loading ? "—" : appointments.length}</strong><small>Across all request statuses</small></div>
        <div className="summary-card"><span>PENDING</span><strong>{loading ? "—" : pending}</strong><small>Awaiting staff review</small></div>
        <div className="summary-card"><span>ACTIVE QUEUE</span><strong>{loading ? "—" : activeQueues}</strong><small>{nextSchedule ? `Next: ${nextSchedule}` : "No active appointments"}</small></div>
      </section>
      <section className="panel" id="appointments">
        <div className="panel-heading"><div><h2>Appointment requests</h2><p className="muted">Live records loaded from the appointment API.</p></div><label className="search-label" htmlFor="appointment-search">Search<input id="appointment-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Student, service or status" /></label></div>
        {error && <div className="error" role="alert"><strong>Something went wrong:</strong> {error}{!appointments.length && <button className="retry-button" type="button" onClick={load}>Try again</button>}</div>}
        {loading ? <p className="loading" role="status">Loading appointments…</p> : <AppointmentTable appointments={shown} onDelete={handleDelete} onCancel={handleCancel} onConfirm={handleConfirm} role={user.role} busyId={busyId} />}
      </section>
    </main>
    <footer className="footer">PARSU Student Appointment and Queue Management · React + Express + MySQL</footer>
  </>;
}
