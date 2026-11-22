export const APPOINTMENT_STATUSES = ["pending", "confirmed", "serving", "completed", "cancelled"];

export function isValidId(value) {
  return typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

function isRealDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function validateAppointment(body = {}) {
  const errors = [];
  const studentId = Number(body.student_id);
  const serviceId = Number(body.service_id);
  const scheduleId = Number(body.schedule_id);
  const purpose = typeof body.purpose === "string" ? body.purpose.trim() : "";

  if (!Number.isSafeInteger(studentId) || studentId < 1) errors.push("student_id must be a positive whole number");
  if (!Number.isSafeInteger(serviceId) || serviceId < 1) errors.push("service_id must be a positive whole number");
  if (!Number.isSafeInteger(scheduleId) || scheduleId < 1) errors.push("schedule_id must be a positive whole number");
  if (!purpose) errors.push("purpose is required");
  if (purpose.length > 2000) errors.push("purpose must be 2000 characters or less");
  if (!APPOINTMENT_STATUSES.includes(body.status)) errors.push(`status must be one of: ${APPOINTMENT_STATUSES.join(", ")}`);

  let reviewedBy = null;
  if (body.reviewed_by !== undefined && body.reviewed_by !== null && body.reviewed_by !== "") {
    reviewedBy = Number(body.reviewed_by);
    if (!Number.isSafeInteger(reviewedBy) || reviewedBy < 1) errors.push("reviewed_by must be null or a positive whole number");
  }
  return { errors, value: { student_id: studentId, service_id: serviceId, schedule_id: scheduleId, purpose, status: body.status, reviewed_by: reviewedBy } };
}

export function validateConfirmation(body = {}) {
  const staffId = Number(body.staff_id);
  const errors = [];
  if (!Number.isSafeInteger(staffId) || staffId < 1) errors.push("staff_id must be a positive whole number");
  return { errors, value: { staff_id: staffId } };
}
