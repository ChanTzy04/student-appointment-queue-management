import React from "react";
import { useEffect, useState } from "react";
import { createAppointment, getSchedules, getServices, getStudents } from "../api.js";

function dateLabel(value) {
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en", { weekday: "short", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}
function timeLabel(value) {
  const [hour, minute] = String(value).slice(0, 5).split(":").map(Number);
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2020, 0, 1, hour, minute)));
}

export default function BookingForm({ user, onCancel, onBooked }) {
  const [students, setStudents] = useState([]);
  const [services, setServices] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [scheduleId, setScheduleId] = useState("");
  const [purpose, setPurpose] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getStudents(), getServices()]).then(([studentRows, serviceRows]) => {
      if (!active) return;
      setStudents(studentRows);
      setServices(serviceRows);
      const selectedStudentId = user.role === "student" ? user.student_id : studentRows[0]?.student_id;
      if (selectedStudentId) setStudentId(String(selectedStudentId));
      if (serviceRows.length) setServiceId(String(serviceRows[0].service_id));
    }).catch((err) => active && setError(err.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!serviceId) { setSchedules([]); setScheduleId(""); return undefined; }
    let active = true;
    setSchedules([]);
    setScheduleId("");
    getSchedules(serviceId).then((rows) => {
      if (!active) return;
      setSchedules(rows);
      if (rows.length) setScheduleId(String(rows[0].schedule_id));
    }).catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [serviceId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!studentId || !serviceId || !scheduleId || !purpose.trim()) {
      setError("Choose a student, service, available time, and enter the purpose for your request.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createAppointment({
        student_id: Number(studentId),
        service_id: Number(serviceId),
        schedule_id: Number(scheduleId),
        purpose: purpose.trim(),
        status: "pending",
        reviewed_by: null,
      });
      await onBooked(created);
    } catch (err) { setError(err.message); }
    finally { setSubmitting(false); }
  }

  if (loading) return <section className="panel booking-panel"><p role="status">Loading booking options…</p></section>;

  return <section className="panel booking-panel" aria-labelledby="booking-heading">
    <div className="panel-heading"><div><h2 id="booking-heading">Book a service</h2><p className="muted">Choose a student, service, and available time. Requests are sent to staff as pending.</p></div></div>
    {error && <div className="error" role="alert">{error}</div>}
    {!students.length || !services.length ? <div className="empty-state"><strong>Booking options are unavailable</strong><span>Check that the database schema and seed data are installed and the API is running.</span></div> : <form onSubmit={handleSubmit}>
      <div className="booking-fields">
        <label htmlFor="booking-student">Student
          <select id="booking-student" value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={user.role === "student"} required>
            <option value="" disabled>Select a student</option>
            {students.map((student) => <option key={student.student_id} value={student.student_id}>{student.full_name} · {student.student_no}</option>)}
          </select>
        </label>
        <label htmlFor="booking-service">Service
          <select id="booking-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
            <option value="" disabled>Select a service</option>
            {services.map((service) => <option key={service.service_id} value={service.service_id}>{service.service_name} — {service.office_name}</option>)}
          </select>
        </label>
        <label htmlFor="booking-schedule">Available date and time
          <select id="booking-schedule" value={scheduleId} onChange={(e) => setScheduleId(e.target.value)} disabled={!schedules.length} required>
            {!schedules.length && <option value="">No upcoming slots for this service</option>}
            {schedules.map((slot) => <option key={slot.schedule_id} value={slot.schedule_id}>{dateLabel(slot.schedule_date)} · {timeLabel(slot.start_time)}–{timeLabel(slot.end_time)} · {slot.remaining} spots left</option>)}
          </select>
        </label>
        <label htmlFor="booking-purpose">Purpose of appointment
          <textarea id="booking-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} rows="4" maxLength="2000" placeholder="Briefly explain what you need help with" required />
          <small>{purpose.length}/2000 characters</small>
        </label>
      </div>
      <div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit" disabled={submitting || !scheduleId}>{submitting ? "Sending request…" : "Submit appointment request"}</button></div>
      <p className="account-note">Authentication is not enabled. Passwords are not verified and API access is not restricted. Do not use real personal or medical information.</p>
    </form>}
  </section>;
}
