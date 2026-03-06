import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

const db = new Database("lovelog.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS moments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT,
    date TEXT NOT NULL,
    image_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bucket_list (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS anniversaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    reminder_days INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER,
    type TEXT NOT NULL, -- 'image' or 'video'
    url TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(album_id) REFERENCES albums(id) ON DELETE CASCADE
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use("/uploads", express.static(uploadDir));

  // API Routes
  app.post("/api/upload", upload.single("file"), (req: any, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    res.json({ url: `/uploads/${req.file.filename}` });
  });

  app.get("/api/moments", (req, res) => {
    const moments = db.prepare("SELECT * FROM moments ORDER BY date DESC").all();
    res.json(moments);
  });

  app.post("/api/moments", (req, res) => {
    const { title, content, date, image_url } = req.body;
    const info = db.prepare("INSERT INTO moments (title, content, date, image_url) VALUES (?, ?, ?, ?)").run(title, content, date, image_url);
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/bucket-list", (req, res) => {
    const list = db.prepare("SELECT * FROM bucket_list ORDER BY created_at DESC").all();
    res.json(list);
  });

  app.post("/api/bucket-list", (req, res) => {
    const { task } = req.body;
    const info = db.prepare("INSERT INTO bucket_list (task) VALUES (?)").run(task);
    res.json({ id: info.lastInsertRowid });
  });

  app.patch("/api/bucket-list/:id", (req, res) => {
    const { completed } = req.body;
    db.prepare("UPDATE bucket_list SET completed = ? WHERE id = ?").run(completed ? 1 : 0, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/bucket-list/:id", (req, res) => {
    db.prepare("DELETE FROM bucket_list WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/moments/:id", (req, res) => {
    db.prepare("DELETE FROM moments WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/anniversaries", (req, res) => {
    const anniversaries = db.prepare("SELECT * FROM anniversaries ORDER BY date ASC").all();
    res.json(anniversaries);
  });

  app.post("/api/anniversaries", (req, res) => {
    const { title, date, reminder_days } = req.body;
    const info = db.prepare("INSERT INTO anniversaries (title, date, reminder_days) VALUES (?, ?, ?)").run(title, date, reminder_days || 0);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/anniversaries/:id", (req, res) => {
    db.prepare("DELETE FROM anniversaries WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Albums & Media
  app.get("/api/albums", (req, res) => {
    const albums = db.prepare("SELECT * FROM albums ORDER BY created_at DESC").all();
    res.json(albums);
  });

  app.post("/api/albums", (req, res) => {
    const { name, description } = req.body;
    const info = db.prepare("INSERT INTO albums (name, description) VALUES (?, ?)").run(name, description);
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/albums/:id/media", (req, res) => {
    const media = db.prepare("SELECT * FROM media WHERE album_id = ? ORDER BY created_at DESC").all(req.params.id);
    res.json(media);
  });

  app.post("/api/media", (req, res) => {
    const { album_id, type, url, description } = req.body;
    const info = db.prepare("INSERT INTO media (album_id, type, url, description) VALUES (?, ?, ?, ?)").run(album_id, type, url, description);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/media/:id", (req, res) => {
    db.prepare("DELETE FROM media WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
