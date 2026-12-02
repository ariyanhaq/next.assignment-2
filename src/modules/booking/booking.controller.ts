import { RequestHandler } from "express";
import { bookingService } from "./booking.service";

const createBooking: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(req.body, Number(req.user?.id));

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


const getUserBookings: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBookings(Number(req.user?.id));
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingService.cancelBooking(
      req.params.id as string,
      Number(req.user?.id),
    );
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};


