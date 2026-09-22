import { supabase } from "../config/supabaseClient.js";

const formatFRP = (f) => {
  if (!f) return null;
  return {
    _id: f.id,
    id: f.id,
    title: f.title || "FRP Project",
    description: f.description || "",
    userId: f.user_id,
    details: f.details || {},
    createdAt: f.created_at || f.createdAt,
    updatedAt: f.updated_at || f.updatedAt,
    ...f.details,
  };
};

export const createFRP = async (req, res) => {
  try {
    const payload = req.body || {};
    const { title, description, user_id, ...rest } = payload;
    const currentUserId = req.admin?.id || req.admin?._id;

    const { data: created, error } = await supabase
      .from("frp")
      .insert([
        {
          title: title || "FRP Project",
          description: description || "",
          user_id: user_id || currentUserId,
          details: rest,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(formatFRP(created));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getFRPs = async (req, res) => {
  try {
    const { data: frps, error } = await supabase
      .from("frp")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json((frps || []).map(formatFRP));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateFRP = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const { title, description, ...rest } = payload;

    const { data: updated, error } = await supabase
      .from("frp")
      .update({
        title: title || undefined,
        description: description || undefined,
        details: rest,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "FRP record not found" });
    }

    res.json(formatFRP(updated));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteFRP = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("frp").delete().eq("id", id);
    if (error) throw error;
    res.json({ message: "FRP data deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};