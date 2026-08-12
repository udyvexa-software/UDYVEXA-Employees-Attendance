// /config/middleware.js
import cors from "cors";
import express from "express";
import morgan from "morgan";

export const setupMiddleware = (app) => {
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true }));
  // app.use(morgan("dev"));
};
