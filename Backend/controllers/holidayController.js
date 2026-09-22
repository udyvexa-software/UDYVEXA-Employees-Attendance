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
    const { data: created, error } = await supabase
      .from("holidays")
      .insert([
        {
          title: title.trim(),
          date: new Date(date).toISOString(),
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Error creating holiday", error: error.message });
    }

    // Broadcast notifications to all admins
    const currentUserId = req.admin?.id || req.admin?._id;
    const { data: admins } = await supabase.from("admins").select("id");

    for (const admin of admins || []) {
      if (String(admin.id) !== String(currentUserId)) {
        await createNotificationHelper({
          title: "New Holiday Added",
          message: `A new holiday "${title}" has been added on ${new Date(date).toDateString()}.`,
          type: "holiday",
          sender: currentUserId,
          recipient: admin.id,
          targetTab: "attendance",
        });
      }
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
    const { error } = await supabase.from("holidays").delete().eq("id", id);

    if (error) {
      return res.status(404).json({ message: "Holiday not found or delete failed" });
    }

    res.json({ message: "Holiday removed" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
