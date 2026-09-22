import { supabase } from "../config/supabaseClient.js";

const formatCollegeRecord = (c) => {
  if (!c) return null;
  return {
    _id: c.id,
    id: c.id,
    name: c.name,
    code: c.code || "",
    location: c.location || "",
    details: c.details || {},
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    ...c.details,
  };
};

const formatInstituteRecord = (i) => {
  if (!i) return null;
  return {
    _id: i.id,
    id: i.id,
    name: i.name,
    code: i.code || "",
    location: i.location || "",
    details: i.details || {},
    createdAt: i.created_at,
    updatedAt: i.updated_at,
    ...i.details,
  };
};

export const getColleges = async (req, res) => {
  try {
    const { data: colleges, error } = await supabase
      .from("colleges")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.status(200).json((colleges || []).map(formatCollegeRecord));
  } catch (error) {
    res.status(500).json({ message: "Error fetching colleges", error: error.message });
  }
};

export const createCollege = async (req, res) => {
  try {
    const payload = req.body || {};
    const { name, code, location, ...rest } = payload;

    const { data: created, error } = await supabase
      .from("colleges")
      .insert([
        {
          name: name || "College",
          code: code || "",
          location: location || "",
          details: rest,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(formatCollegeRecord(created));
  } catch (error) {
    res.status(500).json({ message: "Error creating college", error: error.message });
  }
};

export const updateCollege = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const { name, code, location, ...rest } = payload;

    const { data: updated, error } = await supabase
      .from("colleges")
      .update({
        name: name || undefined,
        code: code || undefined,
        location: location || undefined,
        details: rest,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "College not found" });
    }

    res.status(200).json(formatCollegeRecord(updated));
  } catch (error) {
    res.status(500).json({ message: "Error updating college", error: error.message });
  }
};

export const deleteCollege = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("colleges").delete().eq("id", id);
    if (error) {
      return res.status(404).json({ message: "College not found" });
    }
    res.status(200).json({ message: "College deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting college", error: error.message });
  }
};

export const getInstitutes = async (req, res) => {
  try {
    const { data: institutes, error } = await supabase
      .from("institutes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.status(200).json((institutes || []).map(formatInstituteRecord));
  } catch (error) {
    res.status(500).json({ message: "Error fetching institutes", error: error.message });
  }
};

export const createInstitute = async (req, res) => {
  try {
    const payload = req.body || {};
    const { name, code, location, ...rest } = payload;

    const { data: created, error } = await supabase
      .from("institutes")
      .insert([
        {
          name: name || "Institute",
          code: code || "",
          location: location || "",
          details: rest,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(formatInstituteRecord(created));
  } catch (error) {
    res.status(500).json({ message: "Error creating institute", error: error.message });
  }
};

export const updateInstitute = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const { name, code, location, ...rest } = payload;

    const { data: updated, error } = await supabase
      .from("institutes")
      .update({
        name: name || undefined,
        code: code || undefined,
        location: location || undefined,
        details: rest,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "Institute not found" });
    }

    res.status(200).json(formatInstituteRecord(updated));
  } catch (error) {
    res.status(500).json({ message: "Error updating institute", error: error.message });
  }
};

export const deleteInstitute = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("institutes").delete().eq("id", id);
    if (error) {
      return res.status(404).json({ message: "Institute not found" });
    }
    res.status(200).json({ message: "Institute deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting institute", error: error.message });
  }
};
