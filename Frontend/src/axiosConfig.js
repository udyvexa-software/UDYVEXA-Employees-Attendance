import axios from "axios";

// Set base URL to include /api prefix required by backend routes
const rawBaseURL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
const BASE_URL = rawBaseURL.endsWith("/api")
  ? rawBaseURL
  : `${rawBaseURL.replace(/\/$/, "")}/api`;

axios.defaults.withCredentials = true;
axios.defaults.baseURL = BASE_URL;

export default axios;

