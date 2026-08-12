// Frontend/src/components/admin/sections/EditProfileSection.jsx
import React, { useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Lock, Camera, ArrowLeft, Eye, EyeOff } from "lucide-react";
import axios from "../../../axiosConfig";
import { compressImage } from "../../../utils/imageCompressor";

const EditProfileSection = ({ admin, onProfilePictureUpdate, onChangeTab }) => {
  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false,
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const firstPermission =
    admin.role === "Supreme"
      ? "attendance"
      : Object.keys(admin.permissions || {}).find(
          (key) => admin.permissions[key] === true
        ) || "no-access";

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };
  
  const toggleShowPassword = (field) => {
    setShowPasswords(prev => ({...prev, [field]: !prev[field]}));
  };

  const handleProfilePictureChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Invalid image format. Please select an image file (PNG, JPG, WEBP)." });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "Image exceeds maximum size of 5MB." });
      return;
    }

    try {
      const compressed = await compressImage(file, 300, 300, 0.85);
      setProfilePicture(compressed);
      setPreview(compressed);
    } catch (err) {
      console.error("Compression error:", err);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result);
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    try {
      await axios.post("/admin/change-password", passwordData);
      setMessage({ type: "success", text: "Password changed successfully." });
      setPasswordData({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Error changing password.",
      });
    }
  };

  const handleProfilePictureSubmit = async (e) => {
    e.preventDefault();
    if (!profilePicture) {
      setMessage({ type: "error", text: "Please select a profile picture first." });
      return;
    }
    setUploading(true);
    try {
      const res = await axios.post(
        "/admin/profile-picture",
        { profilePicture },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      const updatedPic = res.data?.profilePicture || profilePicture;
      setMessage({
        type: "success",
        text: "Profile picture uploaded successfully.",
      });
      if (onProfilePictureUpdate) {
        onProfilePictureUpdate(updatedPic);
      }
      setPreview(null);
      setProfilePicture(null);
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        (error.response?.status === 404
          ? "API route not found or session invalid."
          : "Upload failed. Please try again.");
      setMessage({
        type: "error",
        text: errorMsg,
      });
    } finally {
      setUploading(false);
    }
  };

  const profilePictureUrl = admin.profilePicture
    ? admin.profilePicture
    : `https://ui-avatars.com/api/?name=${admin.name}&background=random`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-md border">
        <div className="flex items-center mb-4">
          <button
            onClick={() => onChangeTab(firstPermission)}
            className="p-2 rounded-full hover:bg-gray-100 mr-2"
          >
            <ArrowLeft className="w-6 h-6 text-gray-500" />
          </button>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-800">
            Edit Profile
          </h2>
        </div>

        {message.text && (
          <div
            className={`p-4 mb-4 text-sm rounded-lg ${
              message.type === "success"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="flex flex-col items-center">
              <img
                src={preview || profilePictureUrl}
                alt="Profile"
                className="w-32 h-32 rounded-full object-cover mb-4"
              />
              <form onSubmit={handleProfilePictureSubmit} className="w-full">
                <div className="flex items-center justify-center w-full">
                  <label
                    htmlFor="dropzone-file"
                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Camera className="w-8 h-8 mb-3 text-gray-400" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span>
                      </p>
                      <p className="text-xs text-gray-500">PNG, JPG</p>
                    </div>
                    <input
                      id="dropzone-file"
                      type="file"
                      className="hidden"
                      onChange={handleProfilePictureChange}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="mt-4 w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
                >
                  Upload Picture
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-600">
                  Name
                </label>
                <div className="flex items-center mt-1 p-3 rounded-lg bg-slate-100">
                  <User className="w-5 h-5 text-slate-400 mr-2" />
                  <p className="text-slate-800">{admin.name}</p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600">
                  Email
                </label>
                <div className="flex items-center mt-1 p-3 rounded-lg bg-slate-100">
                  <Mail className="w-5 h-5 text-slate-400 mr-2" />
                  <p className="text-slate-800">{admin.email}</p>
                </div>
              </div>
            </div>

            <hr className="my-6" />

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-600">
                  Change Password
                </label>
                <div className="relative mt-1">
                  <Lock className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords.old ? "text" : "password"}
                    name="oldPassword"
                    placeholder="Old Password"
                    value={passwordData.oldPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-10 pr-10 py-2 border rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200"
                  />
                   <button type="button" onClick={() => toggleShowPassword('old')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPasswords.old ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div>
                <div className="relative">
                  <Lock className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords.new ? "text" : "password"}
                    name="newPassword"
                    placeholder="New Password"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-10 pr-10 py-2 border rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200"
                  />
                   <button type="button" onClick={() => toggleShowPassword('new')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div>
                <div className="relative">
                  <Lock className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords.confirm ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm New Password"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-10 pr-10 py-2 border rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200"
                  />
                   <button type="button" onClick={() => toggleShowPassword('confirm')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
              >
                Change Password
              </button>
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default EditProfileSection;

