const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
export const API_ORIGIN = new URL(API, window.location.href).origin;

async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      headers: { ...(options?.body ? { "Content-Type": "application/json" } : {}), ...options?.headers },
    });
  } catch {
    throw new Error("Cannot reach the API. Check that the server is running and VITE_API_URL is correct.");
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.errors?.join("; ") || data.error || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export const getAppointments = () => request("/appointments");
export const resolveIdentity = (payload) => request("/identities", { method: "POST", body: JSON.stringify(payload) });
export const deleteAppointment = (id) => request(`/appointments/${encodeURIComponent(id)}`, { method: "DELETE" });
export const cancelAppointment = (appointment) => request(`/appointments/${encodeURIComponent(appointment.appointment_id)}`, {
  method: "PUT",
  body: JSON.stringify({
    student_id: appointment.student_id,
    service_id: appointment.service_id,
    schedule_id: appointment.schedule_id,
    purpose: appointment.purpose,
    status: "cancelled",
    reviewed_by: appointment.reviewed_by,
  }),
});
export const getStudents = () => request("/students");
export const getServices = () => request("/services");
export const getSchedules = (serviceId) => request(`/schedules?service_id=${encodeURIComponent(serviceId)}`);
export const createAppointment = (payload) => request("/appointments", { method: "POST", body: JSON.stringify(payload) });
export const confirmAppointment = (id, staffId) => request(`/appointments/${encodeURIComponent(id)}/confirm`, {
  method: "POST",
  body: JSON.stringify({ staff_id: staffId }),
});
