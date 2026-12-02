import { RequestHandler } from "express";
import { eventService } from "./event.service";


const createEvent: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.createEvent(req.body, req?.user?.id);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    next(error)
  }
};

const getEvent: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.getEvents(req.query.search as string);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
   next(error)
  }
};

const getSingleEvent: RequestHandler = async (req, res,next) => {
  try {
    const id = req.params.id;
    const result = await eventService.getSingleEvent(id as string);
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
   next(error)
  }
};

const updateEvent: RequestHandler = async (req, res,next) => {
  try {
    const result = await eventService.updateEvent(
      req.params.id as string,
      req.body,
      Number(req.user?.id),
    );
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
   next(error)
  }
};

const deleteEvent: RequestHandler = async (req, res,next) => {
  try {
    await eventService.deleteEvent(
      req.params.id as string,
      Number(req.user?.id),
    );
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
   next(error)
  }
};

export const eventController = {
  createEvent,
  getEvent,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
