// /config/middleware.js
import express from "express";

/**
 * Registers shared request body parsing middleware for the Express app.
 */
export const setupMiddleware = (app) => {
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ extended: true, limit: "20mb" }));
};
