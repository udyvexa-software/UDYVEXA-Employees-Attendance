import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://lctrzzgzxmxixrejtgvr.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxjdHJ6emd6eG14aXhyZWp0Z3ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NDM2MDAsImV4cCI6MjEwMTQxOTYwMH0.OdU1cw_5U4sZSFhX0mxEJFNVI11eNNQG78ANNL_omPs";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export default supabase;
