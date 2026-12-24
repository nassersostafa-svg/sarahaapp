import Message from "../../model/message.model.js";
import User from "../../model/user.model.js";
import { saveFiles } from "../../utils/storage/index.js";

/** The receiver never learns who wrote a message, so sender is never returned. */
const publicShape = (message) => ({
  _id: message._id,
  content: message.content,
  attachment: (message.attachment || []).map((item) => ({
    secure_url: item.secure_url,
  })),
  createdAt: message.createdAt,
});

export const sendMessage = async (req, res) => {
  const { receiver } = req.params;
  const content = (req.body.content || "").trim();
  const files = Array.isArray(req.files) ? req.files : [];

  if (!content && files.length === 0) {
    throw new Error("Write something or attach an image", { cause: 400 });
  }

  const receiverExist = await User.findOne({ _id: receiver, deletedAt: { $exists: false } });
  if (!receiverExist) {
    throw new Error("This profile does not exist", { cause: 404 });
  }

  const attachment = await saveFiles(files, `messages/${receiver}`);

  const message = await Message.create({
    receiver,
    content,
    attachment,
    sender: req.user?._id,
  });

  return res.status(201).json({
    message: "Message sent successfully",
    success: true,
    data: { _id: message._id, createdAt: message.createdAt },
  });
};

export const getInbox = async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);

  const [messages, total] = await Promise.all([
    Message.find({ receiver: req.user._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Message.countDocuments({ receiver: req.user._id }),
  ]);

  return res.status(200).json({
    message: "Inbox fetched successfully",
    success: true,
    data: {
      messages: messages.map(publicShape),
      page,
      limit,
      total,
      pages: Math.max(Math.ceil(total / limit), 1),
    },
  });
};

export const getMessages = async (req, res) => {
  const message = await Message.findOne({ _id: req.params.id, receiver: req.user._id });
  if (!message) {
    throw new Error("Message not found", { cause: 404 });
  }

  return res.status(200).json({
    message: "Message fetched successfully",
    success: true,
    data: publicShape(message),
  });
};
