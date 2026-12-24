import User from "../../model/user.model.js";
import Message from "../../model/message.model.js";
import { Token } from "../../model/token.model.js";
import { comparePassword, hashPassword } from "../../utils/hash/index.js";
import { removeFile, saveFile } from "../../utils/storage/index.js";

/** What any visitor may see about a profile: no email, phone, or birth date. */
const publicShape = (user, messageCount) => ({
  _id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  fullName: user.fullName,
  profile: user.profile?.secure_url ? { secure_url: user.profile.secure_url } : null,
  joinedAt: user.createdAt,
  messageCount,
});

export const updatePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    throw new Error("Both old and new passwords are required", { cause: 400 });
  }
  if (String(newPassword).length < 8) {
    throw new Error("The new password must be at least 8 characters", { cause: 400 });
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new Error("User not found", { cause: 404 });
  }

  const isMatch = await comparePassword(oldPassword, user.password || "");
  if (!isMatch) {
    throw new Error("Old password is incorrect", { cause: 400 });
  }

  user.password = await hashPassword(newPassword);
  user.credentialsUpdateAt = new Date();
  await user.save();

  await Token.deleteMany({ user: user._id, type: "refresh" });

  return res.status(200).json({ message: "Password updated successfully", success: true });
};

export const uploadprofilelocal = async (req, res) => {
  if (!req.file) {
    throw new Error("No file uploaded", { cause: 400 });
  }

  const previous = req.user.profile;
  const saved = await saveFile(req.file, `users/${req.user._id}/profile`);

  const userExist = await User.findByIdAndUpdate(
    req.user._id,
    { profile: saved },
    { new: true }
  );
  if (!userExist) {
    throw new Error("User not found", { cause: 404 });
  }

  await removeFile(previous);

  return res.status(200).json({
    message: "Profile updated successfully",
    success: true,
    data: { secure_url: saved.secure_url },
  });
};

export const uploadprofilecloud = async (req, res) => {
  // Same path as the local upload: storage decides where the file ends up.
  return uploadprofilelocal(req, res);
};

export const deleteAccount = async (req, res) => {
  await User.updateOne(
    { _id: req.user._id },
    { deletedAt: new Date(), credentialsUpdateAt: new Date() }
  );

  await Token.deleteMany({ user: req.user._id });

  return res.status(200).json({
    message: "Account deleted successfully",
    success: true
  });
};

export const getprofile = async (req, res) => {
  const messageCount = await Message.countDocuments({ receiver: req.user._id });
  return res.status(200).json({
    message: "Profile fetched successfully",
    success: true,
    data: publicShape(req.user, messageCount),
  });
};

export const getPublicProfile = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, deletedAt: { $exists: false } });
  if (!user) {
    throw new Error("Profile not found", { cause: 404 });
  }
  const messageCount = await Message.countDocuments({ receiver: user._id });
  return res.status(200).json({
    message: "Profile fetched successfully",
    success: true,
    data: publicShape(user, messageCount),
  });
};
