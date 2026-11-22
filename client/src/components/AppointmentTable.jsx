import React from "react";
import AppointmentRow from "./AppointmentRow.jsx";

export default function AppointmentTable({ appointments, onDelete, onCancel, onConfirm, role, busyId }) {
  if (!appointments.length) {
    return <div className="empty-state"><strong>No matching appointments</strong><span>Try another search, or create a new appointment request.</span></div>;
  }
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Student appointment requests</caption>
        <thead><tr><th>Appointment</th><th>Service / office</th><th>Schedule</th><th>Status</th><th>Queue</th><th>Actions</th></tr></thead>
        <tbody>{appointments.map((appointment) => <AppointmentRow key={appointment.appointment_id} appointment={appointment} onDelete={onDelete} onCancel={onCancel} onConfirm={onConfirm} role={role} busy={busyId === appointment.appointment_id} />)}</tbody>
      </table>
    </div>
  );
}
