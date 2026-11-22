import test from "node:test";
import assert from "node:assert/strict";
import { isValidId, validateAppointment, validateConfirmation } from "./validate.js";

const valid = { student_id: 1, service_id: 2, schedule_id: 2, purpose: "Discuss enrollment", status: "pending", reviewed_by: null };

test("accepts a valid appointment and normalizes purpose whitespace", () => {
  const { errors, value } = validateAppointment({ ...valid, purpose: "  Discuss enrollment  " });
  assert.deepEqual(errors, []);
  assert.equal(value.purpose, "Discuss enrollment");
});

test("rejects missing required foreign keys and purpose", () => {
  const { errors } = validateAppointment({ status: "pending" });
  assert.equal(errors.length, 4);
});

test("rejects non-enum statuses and overlong purpose", () => {
  const { errors } = validateAppointment({ ...valid, status: "approved", purpose: "x".repeat(2001) });
  assert.equal(errors.length, 2);
});

test("requires a positive numeric reviewed_by when provided", () => {
  assert.match(validateAppointment({ ...valid, reviewed_by: "1 OR 1=1" }).errors.join(" "), /reviewed_by/);
});

test("accepts only positive integer path IDs", () => {
  assert.equal(isValidId("42"), true);
  for (const id of ["0", "-1", "1.2", "3 OR 1=1", ""]) assert.equal(isValidId(id), false);
});

test("validates the staff ID used to confirm an appointment", () => {
  assert.deepEqual(validateConfirmation({ staff_id: 2 }), { errors: [], value: { staff_id: 2 } });
  assert.match(validateConfirmation({ staff_id: "bad" }).errors.join(" "), /staff_id/);
});
