import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { ICreateBooking } from "./booking.interface";

const createBooking = async (
  payload: Partial<ICreateBooking> = {},
  attendee_id: number,
) => {
  const { event_id, tickets_booked } = payload;

  if (typeof event_id !== "number" || !Number.isInteger(event_id) || event_id <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  if (
    typeof tickets_booked !== "number" ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    throw new AppError(400, "Invalid ticket quantity");
  }

  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1`, [event_id]);
  const event = eventResult.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (Number(event.organizer_id) === Number(attendee_id)) {
    throw new AppError(403, "You cannot book your own event");
  }

  if (new Date(event.date) <= new Date()) {
    throw new AppError(400, "Cannot book a past event");
  }

  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const seatUpdate = await pool.query(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2 AND available_seats >= $1
     RETURNING *`,
    [tickets_booked, event_id],
  );

  if (seatUpdate.rowCount === 0) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const total_price = Number((Number(event.price) * tickets_booked).toFixed(2));

  const bookingResult = await pool.query(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [event_id, attendee_id, tickets_booked, total_price, "confirmed"],
  );

  return bookingResult.rows[0];
};


const getUserBookings = async (userId: number) => {
  const bookingsResult = await pool.query(
    `SELECT * FROM bookings WHERE attendee_id = $1 ORDER BY created_at DESC`,
    [userId],
  );

  const bookings: unknown[] = [];

  for (const booking of bookingsResult.rows) {
    const eventResult = await pool.query(
      `SELECT id, title, date, location FROM events WHERE id = $1`,
      [booking.event_id],
    );

    bookings.push({
      id: booking.id,
      event: eventResult.rows[0],
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at,
    });
  }

  return bookings;
};

const cancelBooking = async (id: string, userId: number) => {
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, "Invalid booking ID");
  }

  const bookingResult = await pool.query(`SELECT * FROM bookings WHERE id = $1`, [bookingId]);
  const booking = bookingResult.rows[0];

  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  if (Number(booking.attendee_id) !== userId) {
    throw new AppError(403, "You are not allowed to cancel this booking");
  }
  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  const eventResult = await pool.query(`SELECT date FROM events WHERE id = $1`, [booking.event_id]);
  const event = eventResult.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (new Date(event.date) <= new Date()) {
    throw new AppError(400, "Cannot cancel booking for a past event");
  }

  const updated = await pool.query(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 AND status = 'confirmed'
     RETURNING *`,
    [bookingId],
  );

  if (updated.rowCount === 0) {
    throw new AppError(409, "Booking is already cancelled");
  }

  await pool.query(
    `UPDATE events
     SET available_seats = available_seats + $1, updated_at = NOW()
     WHERE id = $2`,
    [booking.tickets_booked, booking.event_id],
  );

  return updated.rows[0];
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking
};