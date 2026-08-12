import { getHolidayModel } from '../models/Holiday.js';
import { getAdminModels } from '../models/Admin.js';
import { getNotificationModel } from '../models/Notification.js';

// @desc    Get all holidays
// @route   GET /api/holidays
// @access  Private
export const getHolidays = async (req, res) => {
  const Holiday = getHolidayModel();
  try {
    const holidays = await Holiday.find({}).sort({ date: 1 });
    res.status(200).json(holidays);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all holidays in descending order
// @route   GET /api/holidays/desc
// @access  Private
export const getHolidaysDesc = async (req, res) => {
	const Holiday = getHolidayModel();
	try {
	  const holidays = await Holiday.find({}).sort({ createdAt: -1 });
	  res.status(200).json(holidays);
	} catch (error) {
	  res.status(500).json({ message: 'Server error', error: error.message });
	}
  };

// @desc    Create a holiday
// @route   POST /api/holidays
// @access  Private/Supreme
export const createHoliday = async (req, res) => {
  const Holiday = getHolidayModel();
  const { Admin } = getAdminModels();
  const Notification = getNotificationModel();

  if (req.admin.role !== 'Supreme') {
    return res.status(403).json({ message: 'Forbidden: Supreme admin access required' });
  }

  const { title, date } = req.body;

  if (!title || !date) {
    return res.status(400).json({ message: 'Please provide title and date' });
  }

  try {
    const holiday = new Holiday({
      title,
      date,
    });

    const createdHoliday = await holiday.save();

    // Create notifications for all admins
    const admins = await Admin.find({});
    const notificationPromises = admins.map(admin => {
      if (admin._id.toString() !== req.admin._id.toString()) {
        const notification = new Notification({
          title: 'New Holiday Added',
          message: `A new holiday "${title}" has been added on ${new Date(date).toDateString()}.`,
          type: 'holiday',
          recipient: admin._id,
        });
        return notification.save();
      }
      return null;
    });

    await Promise.all(notificationPromises);

    res.status(201).json(createdHoliday);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete a holiday
// @route   DELETE /api/holidays/:id
// @access  Private/Supreme
export const deleteHoliday = async (req, res) => {
    const Holiday = getHolidayModel();
    if (req.admin.role !== 'Supreme') {
        return res.status(403).json({ message: 'Forbidden: Supreme admin access required' });
    }

    try {
        const holiday = await Holiday.findById(req.params.id);

        if (holiday) {
            await Holiday.findByIdAndDelete(req.params.id);
            res.json({ message: 'Holiday removed' });
        } else {
            res.status(404).json({ message: 'Holiday not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
