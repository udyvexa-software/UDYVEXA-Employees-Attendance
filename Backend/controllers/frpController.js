import { getFRPModel } from '../models/FRP.js';

export const createFRP = async (req, res) => {
  const FRP = getFRPModel();
  try {
    const frp = new FRP(req.body);
    await frp.save();
    res.status(201).json(frp);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getFRPs = async (req, res) => {
  const FRP = getFRPModel();
  try {
    const frps = await FRP.find();
    res.json(frps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateFRP = async (req, res) => {
  const FRP = getFRPModel();
  try {
    const { id } = req.params;
    const updatedFRP = await FRP.findByIdAndUpdate(id, req.body, { new: true });
    res.json(updatedFRP);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteFRP = async (req, res) => {
  const FRP = getFRPModel();
  try {
    const { id } = req.params;
    await FRP.findByIdAndDelete(id);
    res.json({ message: 'FRP data deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};