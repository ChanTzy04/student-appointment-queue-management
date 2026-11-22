import React from "react";
function dateLabel(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

function timeLabel(value) {
  if (!value) return "";
  const [hour, minute] = String(value).slice(0, 5).split(":").map(Number);
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2020, 0, 1, hour, minute)));
}

export default function AppointmentRow({ appointment, onDelete, onCancel, onConfirm, role, busy }) {
  const status = String(appointment.status || "").toLowerCase();
  const label = `A${String(appointment.appointment_id).padStart(3, "0")}`;
  async function handleDelete() {
    if (window.confirm(`Permanently delete ${label} for ${appointment.student_name}?`)) {
      await onDelete(appointment.appointment_id);
    }
  }
  async function handleCancel() {
    if (window.confirm(`Cancel ${label} for ${appointment.student_name}? Its queue history will be kept.`)) {
      await onCancel(appointment);
    }
  }
  async function handleConfirm() {
    if (window.confirm(`Confirm ${label} and assign a queue number?`)) {
      await onConfirm(appointment);
    }
  }
  const hasQueueHistory = appointment.queue_id != null;
  return (
    <tr>
      <td><strong>{label}</strong><small>{appointment.student_name}</small><small>{appointment.student_no}</small></td>
      <td>{appointment.service_name}<small>{appointment.office_name}</small></td>
      <td>{dateLabel(appointment.schedule_date)}<small>{timeLabel(appointment.start_time)}–{timeLabel(appointment.end_time)}</small></td>
      <td><span className={`status status-${status}`}>{status}</span></td>
      <td>{appointment.queue_number ? <strong>#{appointment.queue_number}</strong> : <span className="muted">—</span>}</td>
      <td>{hasQueueHistory
        ? status === "cancelled" || status === "completed"
          ? <span className="muted">{status === "cancelled" ? "Cancelled" : "History retained"}</span>
          : <button className="text-button" type="button" onClick={handleCancel} disabled={busy}>Cancel</button>
        : <div className="row-actions">
          {role === "staff" && status === "pending" && <button className="text-button" type="button" onClick={handleConfirm} disabled={busy}>Confirm</button>}
          <button className="text-button" type="button" onClick={handleDelete} disabled={busy}>Delete</button>
        </div>}</td>
    </tr>
  );
}
