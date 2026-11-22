USE parsu_appointment_queue;

INSERT INTO schedules (service_id, schedule_date, start_time, end_time, capacity, status)
SELECT sv.service_id, DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY), '09:00:00', '11:00:00', 10, 'open'
FROM services sv
JOIN offices o ON o.office_id = sv.office_id
WHERE sv.is_active = 1
  AND o.is_active = 1
  AND NOT EXISTS (
    SELECT 1
    FROM schedules existing
    WHERE existing.service_id = sv.service_id
      AND existing.schedule_date = DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY)
      AND existing.start_time = '09:00:00'
      AND existing.end_time = '11:00:00'
  );
