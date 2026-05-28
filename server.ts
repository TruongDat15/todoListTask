import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// ----------------------------------------------------
// MongoDB Atlas Connection & Mongoose Setup
// ----------------------------------------------------
let isMongoConnected = false;
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.warn("⚠️ MONGODB_URI environment variable is missing. The app will run in Demo/LocalStorage absolute fallback mode until configured.");
} else {
  mongoose
    .connect(mongoUri)
    .then(() => {
      isMongoConnected = true;
      console.log("🚀 Connected to MongoDB Atlas successfully!");
    })
    .catch((err) => {
      console.error("❌ Failed to connect to MongoDB Atlas:", err.message);
    });
}

// ----------------------------------------------------
// Mongoose Schema Definitions
// ----------------------------------------------------

// User
const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  avatarUrl: String,
  streak: { type: Number, default: 1 },
  lastActiveDate: String,
  createdAt: { type: String, default: () => new Date().toISOString() },
});
const UserModel = (mongoose.models.User || mongoose.model("User", UserSchema)) as any;

// Task
const TaskSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: String,
  priority: { type: String, default: "medium" },
  dueDate: { type: String, required: true },
  category: String,
  completed: { type: Boolean, default: false },
  completedAt: String,
  estimatedTime: { type: Number, default: 25 },
  actualTime: { type: Number, default: 0 },
  recurring: { type: String, default: "none" },
  recurringCustomDays: Number,
  order: { type: Number, default: 0 },
  notes: String,
  createdAt: { type: String, default: () => new Date().toISOString() },
});
TaskSchema.index({ userId: 1, dueDate: 1 });
const TaskModel = (mongoose.models.Task || mongoose.model("Task", TaskSchema)) as any;

// Preferences
const PreferencesSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  theme: { type: String, default: "light" },
  pomodoroWorkTime: { type: Number, default: 25 },
  pomodoroShortBreak: { type: Number, default: 5 },
  pomodoroLongBreak: { type: Number, default: 15 },
  morningReminderTime: { type: String, default: "08:00" },
  eveningReminderTime: { type: String, default: "21:00" },
  enableSound: { type: Boolean, default: true },
  enableNotifications: { type: Boolean, default: true },
});
const PreferencesModel = (mongoose.models.Preferences || mongoose.model("Preferences", PreferencesSchema)) as any;

// FocusSession
const FocusSessionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  taskId: String,
  taskTitle: String,
  duration: { type: Number, required: true },
  completed: { type: Boolean, default: false },
  startTime: { type: String, required: true },
  pattern: String,
});
const FocusSessionModel = (mongoose.models.FocusSession || mongoose.model("FocusSession", FocusSessionSchema)) as any;

// DailyStats
const DailyStatsSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  date: { type: String, required: true },
  productivityScore: { type: Number, default: 0 },
  completedCount: { type: Number, default: 0 },
  pendingCount: { type: Number, default: 0 },
  focusTime: { type: Number, default: 0 },
});
DailyStatsSchema.index({ userId: 1, date: 1 }, { unique: true });
const DailyStatsModel = (mongoose.models.DailyStats || mongoose.model("DailyStats", DailyStatsSchema)) as any;

// Notification
const NotificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: "info" },
  timestamp: { type: String, default: () => new Date().toISOString() },
  read: { type: Boolean, default: false },
});
const NotificationModel = (mongoose.models.Notification || mongoose.model("Notification", NotificationSchema)) as any;

// Seed Data Helpers for Initial User Creation
const getSeedTasks = (userId: string) => [
  {
    id: 'seed-task-1',
    userId,
    title: 'Thiết kế giao diện dashboard năng suất',
    description: 'Tối ưu hóa UI/UX cho màn hình chính, sử dụng phong cách Notion & Linear với tông màu mượt mà.',
    priority: 'high',
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Thiết kế',
    completed: false,
    estimatedTime: 45,
    actualTime: 0,
    recurring: 'none',
    order: 0,
    notes: 'Xem thêm styleguide từ Linear, định nghĩa bảng màu thấu đáo.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed-task-2',
    userId,
    title: 'Luyện tập thể dục 30 phút buổi sáng',
    description: 'Chạy bộ nhẹ nhàng xung quanh công viên và thực hiện các động tác giãn cơ.',
    priority: 'medium',
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Sức khỏe',
    completed: true,
    completedAt: new Date().toISOString(),
    estimatedTime: 30,
    actualTime: 30,
    recurring: 'daily',
    order: 1,
    notes: 'Uống nước đầy đủ trước khi chạy.',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  }
];

const getSeedStats = (userId: string) => {
  const stats = [];
  const today = new Date();
  for (let i = 7; i >= 1; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const completedCount = Math.floor(Math.random() * 4) + 2;
    const focusTime = (completedCount * 25) + Math.floor(Math.random() * 30);
    const score = (completedCount * 15) + Math.floor(focusTime / 5);
    stats.push({
      date: dateStr,
      userId,
      productivityScore: score,
      completedCount,
      pendingCount: Math.floor(Math.random() * 2),
      focusTime,
    });
  }
  return stats;
};

// ----------------------------------------------------
// Express API Endpoints
// ----------------------------------------------------

// Server status & connection health check
app.get("/api/db-status", (req, res) => {
  res.json({
    connected: isMongoConnected,
    mode: isMongoConnected ? "mongodb-atlas" : "local-storage-fallback",
    details: isMongoConnected ? "Connected to MongoDB Atlas Cloud" : "No MONGODB_URI supplied or connection failed"
  });
});

// Authentication & Profile Fetch/Sync
app.post("/api/auth/login", async (req, res) => {
  const { email, username } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  if (!isMongoConnected) {
    return res.json({ fallback: true, message: "MongoDB not connected, client-side only" });
  }

  try {
    const normalizedEmail = email.toLowerCase().trim();
    let user = await UserModel.findOne({ email: normalizedEmail });
    const todayStr = new Date().toISOString().split('T')[0];

    if (!user) {
      // Create new user
      const userId = 'u_' + Math.random().toString(36).substring(2, 11);
      user = new UserModel({
        id: userId,
        username: username?.trim() || email.split('@')[0],
        email: normalizedEmail,
        avatarUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(normalizedEmail)}`,
        streak: 1,
        lastActiveDate: todayStr,
        createdAt: new Date().toISOString(),
      });
      await user.save();

      // Seed Initial Data
      const seedTasks = getSeedTasks(userId);
      await TaskModel.insertMany(seedTasks);

      const seedStats = getSeedStats(userId);
      await DailyStatsModel.insertMany(seedStats);

      // Default Preferences
      const defaultPrefs = new PreferencesModel({
        userId,
        theme: 'light',
        pomodoroWorkTime: 25,
        pomodoroShortBreak: 5,
        pomodoroLongBreak: 15,
        morningReminderTime: '08:00',
        eveningReminderTime: '21:00',
        enableSound: true,
        enableNotifications: true,
      });
      await defaultPrefs.save();

      // Greeting Notification
      const welcomeNotification = new NotificationModel({
        id: 'n_welcome_' + Math.random().toString(36).substring(2, 11),
        userId,
        title: 'Chào mừng bạn đến với Optima! 🎉',
        message: 'Lập kế hoạch cho ngày của bạn để bắt đầu đạt điểm hiệu suất cao hôm nay nhé!',
        type: 'success',
        timestamp: new Date().toISOString(),
        read: false,
      });
      await welcomeNotification.save();
    } else {
      // Handle active streak recalculation
      const lastActive = user.lastActiveDate;
      if (lastActive && lastActive !== todayStr) {
        const lastActiveDateObj = new Date(lastActive);
        const dayDifference = Math.floor((new Date(todayStr).getTime() - lastActiveDateObj.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDifference === 1) {
          user.streak += 1;
        } else if (dayDifference > 1) {
          user.streak = 1;
        }
        user.lastActiveDate = todayStr;
        await user.save();
      }
    }

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Sync complete user data (useful for bulk pull/offline reload)
app.get("/api/sync/:userId", async (req, res) => {
  const { userId } = req.params;
  if (!isMongoConnected) {
    return res.json({ fallback: true });
  }

  try {
    const [tasks, preferences, sessions, stats, notifications, userObj] = await Promise.all([
      TaskModel.find({ userId }).lean(),
      PreferencesModel.findOne({ userId }).lean(),
      FocusSessionModel.find({ userId }).lean(),
      DailyStatsModel.find({ userId }).lean(),
      NotificationModel.find({ userId }).sort({ timestamp: -1 }).lean(),
      UserModel.findOne({ id: userId }).lean(),
    ]);

    res.json({
      user: userObj,
      tasks,
      preferences: preferences || { userId, theme: 'light' },
      sessions,
      stats,
      notifications,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Import local data from local storage when connecting for first time
app.post("/api/sync/import/:userId", async (req, res) => {
  const { userId } = req.params;
  const { tasks, preferences, focusSessions, stats, notifications, user } = req.body;

  if (!isMongoConnected) {
    return res.json({ success: false, message: "MongoDB not connected" });
  }

  try {
    // Save user if exists
    if (user) {
      await UserModel.findOneAndUpdate({ id: userId }, user, { upsert: true });
    }

    // Save preferences
    if (preferences) {
      await PreferencesModel.findOneAndUpdate({ userId }, preferences, { upsert: true });
    }

    // Bulk write tasks (using custom id)
    if (Array.isArray(tasks)) {
      for (const t of tasks) {
        await TaskModel.findOneAndUpdate({ id: t.id }, t, { upsert: true });
      }
    }

    // Bulk write sessions
    if (Array.isArray(focusSessions)) {
      for (const s of focusSessions) {
        await FocusSessionModel.findOneAndUpdate({ id: s.id }, s, { upsert: true });
      }
    }

    // Bulk write statistics
    if (Array.isArray(stats)) {
      for (const st of stats) {
        await DailyStatsModel.findOneAndUpdate({ userId, date: st.date }, st, { upsert: true });
      }
    }

    // Bulk write notifications
    if (Array.isArray(notifications)) {
      for (const n of notifications) {
        await NotificationModel.findOneAndUpdate({ id: n.id }, n, { upsert: true });
      }
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Tasks
app.post("/api/tasks", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  try {
    const taskData = req.body;
    const task = await TaskModel.findOneAndUpdate({ id: taskData.id }, taskData, { upsert: true, new: true });
    res.json(task);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/tasks/:userId/:taskId", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  const { userId, taskId } = req.params;
  try {
    await TaskModel.deleteOne({ id: taskId, userId });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Preferences
app.post("/api/preferences", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  const { userId, prefs } = req.body;
  try {
    const updated = await PreferencesModel.findOneAndUpdate({ userId }, prefs, { upsert: true, new: true });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Focus Sessions
app.post("/api/focus-sessions", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  try {
    const sessionData = req.body;
    const session = await FocusSessionModel.findOneAndUpdate({ id: sessionData.id }, sessionData, { upsert: true, new: true });
    res.json(session);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Daily Stats Records
app.post("/api/stats/record", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  try {
    const statRecord = req.body;
    const stat = await DailyStatsModel.findOneAndUpdate(
      { userId: statRecord.userId, date: statRecord.date },
      statRecord,
      { upsert: true, new: true }
    );
    res.json(stat);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Notifications
app.post("/api/notifications", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  try {
    const notificationData = req.body;
    const notification = await NotificationModel.findOneAndUpdate(
      { id: notificationData.id },
      notificationData,
      { upsert: true, new: true }
    );
    res.json(notification);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/notifications/read/:userId", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  const { userId } = req.params;
  try {
    await NotificationModel.updateMany({ userId }, { $set: { read: true } });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/notifications/:userId", async (req, res) => {
  if (!isMongoConnected) return res.status(400).json({ error: "Local mode fallback" });
  const { userId } = req.params;
  try {
    await NotificationModel.deleteMany({ userId });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// Vite Dev & Production Client Assets Serving Setup
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "localhost", () => {
    console.log(`Server running on localhost:${PORT}`);
  });
}

startServer();
