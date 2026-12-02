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
    admin?.role === "Supreme"
      ? "attendance"
      : Object.keys(admin?.permissions || {}).find(
          (key) => admin?.permissions?.[key] === true
        ) || "no-access";

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };
  
  const toggleShowPassword = (field) => {
    setShowPasswords(prev => ({...prev, [field]: !prev[field]}));
  };

  const handleProfilePictureChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMessage({ type: "", text: "" });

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
    if (!passwordData.oldPassword) {
      setMessage({ type: "error", text: "Please enter your current password." });
      return;
    }
    if (!passwordData.newPassword || passwordData.newPassword.length < 6) {
      setMessage({ type: "error", text: "New password must be at least 6 characters long." });
      return;
    }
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

  const profilePictureUrl = admin?.profilePicture
    ? admin.profilePicture
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(admin?.name || "Admin")}&background=random`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#02122c] via-[#012356] to-[#003882] p-6 md:p-8 text-white shadow-xl shadow-blue-950/20">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-60 h-60 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => onChangeTab(firstPermission)}
              className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
              title="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#004bb0] flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <User className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Profile & Security Preferences
              </h1>
              <p className="text-blue-200/90 text-sm mt-0.5">
                Manage your credentials, update your avatar, and safeguard account security
              </p>
            </div>
          </div>
          <div className="hidden lg:block text-right">
            <span className="text-xs uppercase tracking-wider font-semibold text-blue-300/80">Account Control</span>
            <p className="text-sm font-medium text-white/90">UDYVEXA Technologies</p>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-xs border border-slate-200/80">
        {message.text && (
          <div
            className={`p-4 mb-6 text-xs font-semibold rounded-2xl flex items-center gap-2 ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                : "bg-rose-50 text-rose-700 border border-rose-200/60"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Avatar Upload Column */}
          <div className="lg:col-span-1">
            <div className="flex flex-col items-center bg-slate-50/70 p-6 rounded-2xl border border-slate-200/60">
              <div className="relative mb-4">
                <img
                  src={preview || profilePictureUrl}
                  alt="Profile"
                  className="w-32 h-32 rounded-3xl object-cover border-4 border-white shadow-md shadow-blue-500/10"
                />
              </div>
              <form onSubmit={handleProfilePictureSubmit} className="w-full">
                <div className="flex items-center justify-center w-full">
                  <label
                    htmlFor="dropzone-file"
                    className="flex flex-col items-center justify-center w-full h-28 border-2 border-slate-200 border-dashed rounded-2xl cursor-pointer bg-white hover:bg-sky-50/50 hover:border-[#018ffc]/50 transition"
                  >
                    <div className="flex flex-col items-center justify-center pt-3 pb-3">
                      <Camera className="w-6 h-6 mb-1.5 text-slate-400" />
                      <p className="text-xs font-semibold text-slate-700">
                        Upload new photo
                      </p>
                      <p className="text-[10px] text-slate-400">PNG, JPG, WEBP (Max 5MB)</p>
                    </div>
                    <input
                      id="dropzone-file"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={handleProfilePictureChange}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={uploading}
                  className="mt-3.5 w-full bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white py-2.5 rounded-xl font-semibold text-xs hover:shadow-lg hover:shadow-blue-500/25 transition active:scale-95 disabled:opacity-50"
                >
                  {uploading ? "Updating..." : "Save Profile Picture"}
                </button>
              </form>
            </div>
          </div>

          {/* Account Details & Password Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="flex items-center p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                  <User className="w-4 h-4 text-[#018ffc] mr-2.5 shrink-0" />
                  <p className="text-slate-800 text-sm font-semibold">{admin?.name || "Admin"}</p>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="flex items-center p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                  <Mail className="w-4 h-4 text-[#018ffc] mr-2.5 shrink-0" />
                  <p className="text-slate-800 text-sm font-semibold">{admin?.email || ""}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#018ffc]" />
                Update Security Password
              </h3>

              <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                <div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPasswords.old ? "text" : "password"}
                      name="oldPassword"
                      placeholder="Current Password"
                      value={passwordData.oldPassword}
                      onChange={handlePasswordChange}
                      className="w-full pl-10 pr-10 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/20 outline-none transition"
                    />
                    <button type="button" onClick={() => toggleShowPassword('old')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPasswords.old ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPasswords.new ? "text" : "password"}
                      name="newPassword"
                      placeholder="New Password"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      className="w-full pl-10 pr-10 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/20 outline-none transition"
                    />
                    <button type="button" onClick={() => toggleShowPassword('new')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPasswords.confirm ? "text" : "password"}
                      name="confirmPassword"
                      placeholder="Confirm New Password"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      className="w-full pl-10 pr-10 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/20 outline-none transition"
                    />
                    <button type="button" onClick={() => toggleShowPassword('confirm')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition text-xs active:scale-95 cursor-pointer"
                >
                  Change Password
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default EditProfileSection;

