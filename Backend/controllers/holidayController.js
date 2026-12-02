import { supabase } from "../config/supabaseClient.js";
import { createNotificationHelper } from "./notificationController.js";

const formatHoliday = (h) => {
  if (!h) return null;
  return {
    _id: h.id,
    id: h.id,
    title: h.title,
    date: h.date,
    createdAt: h.created_at || h.createdAt,
    updatedAt: h.updated_at || h.updatedAt,
  };
};

export const getHolidays = async (req, res) => {
  try {
    const { data: holidays, error } = await supabase
      .from("holidays")
      .select("*")
      .order("date", { ascending: true });

    if (error) throw error;
    res.status(200).json((holidays || []).map(formatHoliday));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getHolidaysDesc = async (req, res) => {
  try {
    const { data: holidays, error } = await supabase
      .from("holidays")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.status(200).json((holidays || []).map(formatHoliday));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const createHoliday = async (req, res) => {
  if (req.admin?.role !== "Supreme") {
    return res.status(403).json({ message: "Forbidden: Supreme admin access required" });
  }

  const { title, date } = req.body;

  if (!title || !date) {
    return res.status(400).json({ message: "Please provide title and date" });
  }

  try {
    const parsedHolidayDate = new Date(date);
    if (isNaN(parsedHolidayDate.getTime())) {
      return res.status(400).json({ message: "Invalid holiday date format" });
    }

    const { data: created, error } = await supabase
      .from("holidays")
      .insert([
        {
          title: title.trim(),
          date: parsedHolidayDate.toISOString(),
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("❌ Error creating holiday in Supabase:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });

      const isRlsError =
        error.code === "42501" ||
        String(error.message || "").toLowerCase().includes("row-level security");

      return res.status(500).json({
        message: isRlsError
          ? "Database permission error (RLS): verify SUPABASE_SERVICE_ROLE_KEY on the backend is the service_role secret key, not the anon/publishable key."
          : "Error creating holiday",
        error: error.message,
        code: error.code || undefined,
      });
    }

    const formattedIstDate = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(parsedHolidayDate);

    // Broadcast notifications to all admins (non-fatal if notification dispatch fails)
    try {
      const currentUserId = req.admin?.id || req.admin?._id;
      const { data: admins } = await supabase.from("admins").select("id");

      for (const admin of admins || []) {
        if (String(admin.id) !== String(currentUserId)) {
          await createNotificationHelper({
            title: "New Holiday Added",
            message: `A new holiday "${title.trim()}" has been added on ${formattedIstDate}.`,
            type: "holiday",
            sender: currentUserId,
            recipient: admin.id,
            targetTab: "leave-management",
          });
        }
      }
    } catch (notifErr) {
      console.error("⚠️ Holiday created, but notification broadcast failed:", notifErr?.message || notifErr);
    }

    res.status(201).json(formatHoliday(created));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const deleteHoliday = async (req, res) => {
  if (req.admin?.role !== "Supreme") {
    return res.status(403).json({ message: "Forbidden: Supreme admin access required" });
  }

  try {
    const { id } = req.params;
    const { data: deleted, error } = await supabase
      .from("holidays")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: "Delete failed", error: error.message });
    }
    if (!deleted) {
      return res.status(404).json({ message: "Holiday not found" });
    }

    res.json({ message: "Holiday removed" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
