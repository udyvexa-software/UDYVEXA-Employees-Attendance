import axios from "axios";

// Use explicit VITE_BACKEND_URL when provided; otherwise default to same-origin /api
// (proxied to http://localhost:5000 in Vite dev, rewritten to backend service on Vercel)
const rawBaseURL = (import.meta.env.VITE_BACKEND_URL || "").trim();
const BASE_URL = !rawBaseURL
  ? "/api"
  : rawBaseURL.endsWith("/api")
  ? rawBaseURL
  : `${rawBaseURL.replace(/\/$/, "")}/api`;

axios.defaults.withCredentials = true;
axios.defaults.baseURL = BASE_URL;

export default axios;

