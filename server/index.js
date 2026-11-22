import express from "express";
import cors from "cors";
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";
import { isValidId, validateAppointment, validateConfirmation } from "./validate.js";

const app = express();
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const prototypeDirectory = path.join(projectRoot, "Prototype");
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "32kb" }));
app.get("/prototype/app", (req, res) => {
  const appUrl = new URL(process.env.CLIENT_ORIGIN || "http://localhost:5173");
  if (req.query.book === "1") appUrl.searchParams.set("book", "1");
  if (["student", "staff"].includes(req.query.role)) appUrl.searchParams.set("role", req.query.role);
  res.redirect(appUrl.toString());
});
app.get("/prototype/login.html", (req, res) => {
  const appUrl = new URL(process.env.CLIENT_ORIGIN || "http://localhost:5173");
  if (["student", "staff"].includes(req.query.role)) appUrl.searchParams.set("role", req.query.role);
  res.redirect(appUrl.toString());
});
app.use("/prototype", express.static(prototypeDirectory));

const APPOINTMENT_SELECT = `
  SELECT a.appointment_id, a.student_id, st.student_no, st.full_name AS student_name,
         a.service_id, sv.service_name, o.office_name, a.schedule_id, s.schedule_date,
         s.start_time, s.end_time, a.purpose, a.status, a.reviewed_by,
         a.created_at, qe.queue_id, qe.queue_number, qe.called_at, qe.completed_at
  FROM appointments a
  JOIN students st ON st.student_id = a.student_id
  JOIN services sv ON sv.service_id = a.service_id
  JOIN offices o ON o.office_id = sv.office_id
  JOIN schedules s ON s.schedule_id = a.schedule_id
  LEFT JOIN queue_entries qe ON qe.appointment_id = a.appointment_id`;

app.get("/api/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Identity lookup only; passwords are not authenticated.
app.post("/api/identities", async (req, res) => {
  const { role, id } = req.body ?? {};
  const accountId = typeof id === "string" ? id.trim().toUpperCase() : "";
  if (!["student", "staff"].includes(role) || !accountId) {
    return res.status(400).json({ error: "Choose a valid role and enter an ID" });
  }
  try {
    if (role === "student") {
      const [rows] = await pool.execute(
        "SELECT student_id, student_no, full_name FROM students WHERE student_no = ?",
        [accountId],
      );
      if (!rows.length) return res.status(404).json({ error: "Student account not found" });
      return res.json({ role, ...rows[0] });
    }

    const [rows] = await pool.execute(
      "SELECT staff_id, staff_no, full_name, role AS staff_role FROM staff WHERE staff_no = ? AND is_active = 1",
      [accountId],
    );
    if (!rows.length) return res.status(404).json({ error: "Active staff account not found" });
    res.json({ role, ...rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load the account" });
  }
});

// Lookup routes support booking. The student list is intended only for this unauthenticated prototype.
app.get("/api/students", async (_req, res) => {
  try {
    const [rows] = await pool.execute("SELECT student_id, student_no, full_name FROM students ORDER BY full_name");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load students" });
  }
});

app.get("/api/services", async (_req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT sv.service_id, sv.service_name, sv.description, sv.audience, o.office_name
      FROM services sv JOIN offices o ON o.office_id = sv.office_id
      WHERE sv.is_active = 1 AND o.is_active = 1 ORDER BY o.office_name, sv.service_name`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load services" });
  }
});

app.get("/api/schedules", async (req, res) => {
  const serviceId = String(req.query.service_id ?? "");
  if (!isValidId(serviceId)) return res.status(400).json({ errors: ["service_id must be a positive whole number"] });
  try {
    const [rows] = await pool.execute(`
      SELECT s.schedule_id, s.service_id, s.schedule_date, s.start_time, s.end_time,
             s.capacity, s.status,
             GREATEST(s.capacity - COUNT(CASE WHEN a.status <> 'cancelled' THEN a.appointment_id END), 0) AS remaining
      FROM schedules s
      JOIN services sv ON sv.service_id = s.service_id AND sv.is_active = 1
      LEFT JOIN appointments a ON a.schedule_id = s.schedule_id
      WHERE s.service_id = ? AND s.status = 'open' AND s.schedule_date >= CURRENT_DATE
      GROUP BY s.schedule_id, s.service_id, s.schedule_date, s.start_time, s.end_time, s.capacity, s.status
      HAVING remaining > 0
      ORDER BY s.schedule_date, s.start_time`, [serviceId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load available schedules" });
  }
});

app.get("/api/appointments", async (_req, res) => {
  try {
    const [rows] = await pool.execute(`${APPOINTMENT_SELECT} ORDER BY a.created_at DESC, a.appointment_id DESC`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load appointments" });
  }
});

app.get("/api/appointments/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ errors: ["invalid appointment id"] });
  try {
    const [rows] = await pool.execute(`${APPOINTMENT_SELECT} WHERE a.appointment_id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Appointment not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load the appointment" });
  }
});

app.get("/api/queue-entries", async (_req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT qe.queue_id, qe.appointment_id, qe.queue_number, qe.called_at, qe.completed_at,
             st.student_no, st.full_name AS student_name, sv.service_name, o.office_name,
             a.status, s.schedule_date
      FROM queue_entries qe
      JOIN appointments a ON a.appointment_id = qe.appointment_id
      JOIN students st ON st.student_id = a.student_id
      JOIN services sv ON sv.service_id = a.service_id
      JOIN offices o ON o.office_id = sv.office_id
      JOIN schedules s ON s.schedule_id = a.schedule_id
      ORDER BY s.schedule_date DESC, qe.queue_number`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load queue entries" });
  }
});

async function referencedIdsExist(value, connection = pool) {
  const [[student]] = await connection.execute("SELECT student_id FROM students WHERE student_id = ?", [value.student_id]);
  const [[service]] = await connection.execute("SELECT service_id FROM services WHERE service_id = ? AND is_active = 1", [value.service_id]);
  const [[schedule]] = await connection.execute("SELECT schedule_id, service_id FROM schedules WHERE schedule_id = ?", [value.schedule_id]);
  if (!student) return "student_id does not exist";
  if (!service) return "service_id does not exist or is inactive";
  if (!schedule) return "schedule_id does not exist";
  if (Number(schedule.service_id) !== value.service_id) return "schedule_id must belong to the selected service_id";
  if (value.reviewed_by !== null) {
    const [[staff]] = await connection.execute("SELECT staff_id FROM staff WHERE staff_id = ?", [value.reviewed_by]);
    if (!staff) return "reviewed_by does not exist";
  }
  return null;
}

app.post("/api/appointments", async (req, res) => {
  const { errors, value } = validateAppointment(req.body);
  if (errors.length) return res.status(400).json({ errors });
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const referenceError = await referencedIdsExist(value, connection);
    if (referenceError) {
      await connection.rollback();
      return res.status(400).json({ errors: [referenceError] });
    }

    // Lock the chosen slot while counting and inserting, preventing concurrent overbooking.
    const [[slot]] = await connection.execute(
      "SELECT schedule_id, service_id, schedule_date, status, capacity FROM schedules WHERE schedule_id = ? FOR UPDATE",
      [value.schedule_id],
    );
    if (slot.status !== "open" || String(slot.schedule_date).slice(0, 10) < new Date().toISOString().slice(0, 10)) {
      await connection.rollback();
      return res.status(409).json({ error: "This schedule is closed or no longer available" });
    }
    const [[counts]] = await connection.execute(
      "SELECT COUNT(*) AS booked FROM appointments WHERE schedule_id = ? AND status <> 'cancelled'",
      [value.schedule_id],
    );
    if (Number(counts.booked) >= Number(slot.capacity)) {
      await connection.rollback();
      return res.status(409).json({ error: "This schedule has reached capacity. Choose another available time." });
    }
    const [result] = await connection.execute(
      `INSERT INTO appointments (student_id, service_id, schedule_id, purpose, status, reviewed_by)
       VALUES (?, ?, ?, ?, 'pending', NULL)`,
      [value.student_id, value.service_id, value.schedule_id, value.purpose],
    );
    await connection.commit();
    res.status(201).json({ appointment_id: result.insertId, ...value, status: "pending", reviewed_by: null });
  } catch (err) {
    if (connection) await connection.rollback().catch(() => {});
    console.error(err);
    res.status(500).json({ error: "Could not create appointment" });
  } finally {
    connection?.release();
  }
});

app.post("/api/appointments/:id/confirm", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ errors: ["invalid appointment id"] });
  const { errors, value } = validateConfirmation(req.body);
  if (errors.length) return res.status(400).json({ errors });
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [[appointment]] = await connection.execute(
      "SELECT appointment_id, status, schedule_id FROM appointments WHERE appointment_id = ? FOR UPDATE",
      [req.params.id],
    );
    if (!appointment) {
      await connection.rollback();
      return res.status(404).json({ error: "Appointment not found" });
    }
    if (appointment.status !== "pending") {
      await connection.rollback();
      return res.status(409).json({ error: "Only pending appointments can be confirmed" });
    }
    const [[existingQueue]] = await connection.execute(
      "SELECT queue_id FROM queue_entries WHERE appointment_id = ? FOR UPDATE",
      [req.params.id],
    );
    if (existingQueue) {
      await connection.rollback();
      return res.status(409).json({ error: "Appointment already has queue history" });
    }
    const [[staff]] = await connection.execute(
      "SELECT staff_id FROM staff WHERE staff_id = ? AND is_active = 1",
      [value.staff_id],
    );
    if (!staff) {
      await connection.rollback();
      return res.status(400).json({ errors: ["staff_id does not identify an active staff account"] });
    }
    await connection.execute("SELECT schedule_id FROM schedules WHERE schedule_id = ? FOR UPDATE", [appointment.schedule_id]);
    const [[queue]] = await connection.execute(
      `SELECT COALESCE(MAX(qe.queue_number), 0) AS highest_queue_number
       FROM queue_entries qe
       JOIN appointments a ON a.appointment_id = qe.appointment_id
       WHERE a.schedule_id = ?`,
      [appointment.schedule_id],
    );
    const queueNumber = Number(queue.highest_queue_number) + 1;
    await connection.execute(
      "UPDATE appointments SET status = 'confirmed', reviewed_by = ? WHERE appointment_id = ?",
      [value.staff_id, req.params.id],
    );
    const [queueResult] = await connection.execute(
      "INSERT INTO queue_entries (appointment_id, queue_number) VALUES (?, ?)",
      [req.params.id, queueNumber],
    );
    await connection.commit();
    res.json({
      appointment_id: Number(req.params.id),
      status: "confirmed",
      reviewed_by: value.staff_id,
      queue_id: queueResult.insertId,
      queue_number: queueNumber,
    });
  } catch (err) {
    if (connection) await connection.rollback().catch(() => {});
    console.error(err);
    res.status(500).json({ error: "Could not confirm appointment" });
  } finally {
    connection?.release();
  }
});

app.put("/api/appointments/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ errors: ["invalid appointment id"] });
  const { errors, value } = validateAppointment(req.body);
  if (errors.length) return res.status(400).json({ errors });
  if (value.status === "confirmed") {
    return res.status(409).json({ error: "Use the staff confirmation action to assign a queue number" });
  }
  try {
    const referenceError = await referencedIdsExist(value);
    if (referenceError) return res.status(400).json({ errors: [referenceError] });
    const [result] = await pool.execute(
      `UPDATE appointments SET student_id = ?, service_id = ?, schedule_id = ?, purpose = ?, status = ?, reviewed_by = ?
       WHERE appointment_id = ?`,
      [value.student_id, value.service_id, value.schedule_id, value.purpose, value.status, value.reviewed_by, req.params.id],
    );
    if (!result.affectedRows) {
      const [rows] = await pool.execute("SELECT appointment_id FROM appointments WHERE appointment_id = ?", [req.params.id]);
      if (!rows.length) return res.status(404).json({ error: "Appointment not found" });
    }
    res.json({ appointment_id: Number(req.params.id), ...value });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update appointment" });
  }
});

app.delete("/api/appointments/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ errors: ["invalid appointment id"] });
  try {
    const [queueRows] = await pool.execute("SELECT queue_id FROM queue_entries WHERE appointment_id = ?", [req.params.id]);
    if (queueRows.length) return res.status(409).json({ error: "Appointment has queue history; cancel it instead of deleting it" });
    const [result] = await pool.execute("DELETE FROM appointments WHERE appointment_id = ?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: "Appointment not found" });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete appointment" });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && "body" in err) return res.status(400).json({ errors: ["request body must be valid JSON"] });
  console.error(err);
  res.status(500).json({ error: "Unexpected server error" });
});

const port = Number(process.env.PORT) || 3000;
if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => console.log(`PARSU API listening on http://localhost:${port}`));
}
export default app;
