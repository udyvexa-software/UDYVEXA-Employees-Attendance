// Backend/controllers/academicPartnersController.js
import { getCollegeModel } from "../models/College.js";
import { getInstituteModel } from "../models/Institute.js";

export const getColleges = async (req, res) => {
  try {
    const { College } = getCollegeModel();
    const colleges = await College.find().sort({ createdAt: -1 }).lean();
    res.status(200).json(colleges);
  } catch (error) {
    res.status(500).json({ message: "Error fetching colleges", error: error.message });
  }
};

export const createCollege = async (req, res) => {
  try {
    const { College } = getCollegeModel();
    const newCollege = new College(req.body);
    await newCollege.save();
    res.status(201).json(newCollege);
  } catch (error) {
    res.status(500).json({ message: "Error creating college", error: error.message });
  }
};

export const updateCollege = async (req, res) => {
  try {
    const { College } = getCollegeModel();
    const { id } = req.params;
    const updatedCollege = await College.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updatedCollege) {
      return res.status(404).json({ message: "College not found" });
    }
    res.status(200).json(updatedCollege);
  } catch (error) {
    res.status(500).json({ message: "Error updating college", error: error.message });
  }
};

export const deleteCollege = async (req, res) => {
  try {
    const { College } = getCollegeModel();
    const { id } = req.params;
    const deleted = await College.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "College not found" });
    }
    res.status(200).json({ message: "College deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting college", error: error.message });
  }
};

export const getInstitutes = async (req, res) => {
  try {
    const { Institute } = getInstituteModel();
    const institutes = await Institute.find().sort({ createdAt: -1 }).lean();
    res.status(200).json(institutes);
  } catch (error) {
    res.status(500).json({ message: "Error fetching institutes", error: error.message });
  }
};

export const createInstitute = async (req, res) => {
  try {
    const { Institute } = getInstituteModel();
    const newInstitute = new Institute(req.body);
    await newInstitute.save();
    res.status(201).json(newInstitute);
  } catch (error) {
    res.status(500).json({ message: "Error creating institute", error: error.message });
  }
};

export const updateInstitute = async (req, res) => {
  try {
    const { Institute } = getInstituteModel();
    const { id } = req.params;
    const updatedInstitute = await Institute.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updatedInstitute) {
      return res.status(404).json({ message: "Institute not found" });
    }
    res.status(200).json(updatedInstitute);
  } catch (error) {
    res.status(500).json({ message: "Error updating institute", error: error.message });
  }
};

export const deleteInstitute = async (req, res) => {
  try {
    const { Institute } = getInstituteModel();
    const { id } = req.params;
    const deleted = await Institute.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Institute not found" });
    }
    res.status(200).json({ message: "Institute deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting institute", error: error.message });
  }
};
