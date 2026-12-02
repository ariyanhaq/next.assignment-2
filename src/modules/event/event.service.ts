import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { IEvents } from "./event.interface";

const createEvent = async (payload: Partial<IEvents> = {}, organizer_id: number) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  if (!title || !description || !category || !date || !location) {
    throw new AppError(400, "All event fields are required");
  }
  if (isNaN(new Date(date).getTime())) {
    throw new AppError(400, "Invalid event date");
  }
  if (
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0 ||
    typeof price !== "number" ||
    price < 0
  ) {
    throw new AppError(400, "Invalid total_seats or price");
  }

  const result = await pool.query(
    `
  INSERT INTO events
  (title, description, category, date, location,
   total_seats, available_seats, price, organizer_id)
  VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8)
  RETURNING *
  `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizer_id,
    ],
  );

  return result.rows[0];
};

const getEvents = async (search: string) => {
  let sql = `SELECT * FROM events`;
  const params: any[] = [];

  if (search) {
    sql += `
      WHERE title ILIKE $1
      OR description ILIKE $1
    `;
    params.push(`%${search}%`);
  }

  sql += ` ORDER BY created_at DESC`;

  const result = await pool.query(sql, params);

  return result.rows;
};

const getSingleEvent = async (id: string) => {
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [eventId]);
  const event = result.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id],
  );

  const { created_at, updated_at, ...rest } = event;

  return {
    ...rest,
    organizer: organizerResult.rows[0],
    created_at,
    updated_at,
  };
};

const updateEvent = async (
  id: string,
  payload: Partial<IEvents> = {},
  userId: number,
) => {
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  if (
    !title &&
    !description &&
    !category &&
    !date &&
    !location &&
    total_seats === undefined &&
    price === undefined
  ) {
    throw new AppError(400, "At least one field is required to update");
  }

  if (date !== undefined && isNaN(new Date(date).getTime())) {
    throw new AppError(400, "Invalid event date");
  }
  if (price !== undefined && (typeof price !== "number" || price < 0)) {
    throw new AppError(400, "Price must be 0 or greater");
  }

  const existingRes = await pool.query(`SELECT * FROM events WHERE id = $1`, [eventId]);
  const existing = existingRes.rows[0];
  if (!existing) throw new AppError(404, "Event not found");
  if (Number(existing.organizer_id) !== userId) throw new AppError(403, "Forbidden");

  let newAvailable: number | null = null;
  if (total_seats !== undefined) {
    if (
      typeof total_seats !== "number" ||
      !Number.isInteger(total_seats) ||
      total_seats <= 0
    ) {
      throw new AppError(400, "total_seats must be greater than 0");
    }

    const soldRes = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    const sold = Number(soldRes.rows[0]?.sold ?? 0);
    newAvailable = total_seats - sold;

    if (newAvailable < 0) {
      throw new AppError(400, "total_seats cannot be less than tickets sold");
    }
  }

  const result = await pool.query(
    `
      UPDATE events SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        price = COALESCE($7, price),
        available_seats = COALESCE($8, available_seats),
        updated_at = NOW()
      WHERE id = $9 AND organizer_id = $10
      RETURNING *
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      price ?? null,
      newAvailable,
      eventId,
      userId,
    ],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
};

const deleteEvent = async (id: string, userId: number) => {
  const eventId = Number(id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }
  const existingRes = await pool.query(`SELECT organizer_id FROM events WHERE id = $1`, [eventId]);
  const existing = existingRes.rows[0];

  if (!existing) throw new AppError(404, "Event not found");
  if (Number(existing.organizer_id) !== userId) throw new AppError(403, "Forbidden");

  const booked = await pool.query(
    `SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
    [eventId],
  );
  if (booked.rows.length > 0) {
    throw new AppError(400, "Cannot delete event with confirmed bookings");
  }

  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 AND organizer_id = $2 RETURNING *`,
    [eventId, userId],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  return null;
};

export const eventService = {
  createEvent,
  getEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
