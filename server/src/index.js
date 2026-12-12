
import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import swaggerUi from "swagger-ui-express";
import db from "./db.js";
import sprint2Routes, { listing } from "./sprint2.js";
import sprint3Routes from "./sprint3.js";
import openapi from "./openapi.js";

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET =
  process.env.JWT_SECRET ||
  "local-development-secret-change-before-deployment";

// CORS configuration
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173"
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false
  })
);

app.use(express.json());

// API documentation (Swagger UI)
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(openapi, {
    customSiteTitle: "OuterHeaven API"
  })
);

// Machine-readable specification
app.get("/api/openapi.json", (_req, res) => {
  res.json(openapi);
});

// Safe user data (never expose password hash)
const safeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  programme: u.programme || "",
  campus: u.campus || "",
  bio: u.bio || ""
});

// Authentication middleware
function auth(required = true) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : null;

    if (!token) {
      return required
        ? res.status(401).json({
            message: "Please sign in to continue."
          })
        : next();
    }

    try {
      const claims = jwt.verify(token, JWT_SECRET);
      req.user = db.prepare("SELECT id, role, email FROM users WHERE id=?").get(claims.id);
      if (!req.user) return res.status(401).json({message:"Account not found."});
      next();
    } catch {
      return res.status(401).json({
        message: "Your session has expired. Please sign in again."
      });
    }
  };
}

// Administrator middleware
function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Administrator access required."
    });
  }

  next();
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "OuterHeaven API"
  });
});

// Register
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({
      message: "Name, email and password are required."
    });
  }

  const cleanName = name.trim().replace(/\s+/g, " ");

  if (!/^[A-ZÀ-ÖØ-Ý]/.test(cleanName)) {
    return res.status(400).json({
      message: "Full name must start with an uppercase letter."
    });
  }

  if (
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    return res.status(400).json({
      message:
        "Password must contain at least 8 characters, one uppercase letter, one number and one symbol."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({
      message: "Enter a valid email address."
    });
  }

  try {
    const hash = await bcrypt.hash(password, 12);

    const result = db
      .prepare(
        "INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'student')"
      )
      .run(cleanName, normalizedEmail, hash);

    const user = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(result.lastInsertRowid);

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        email: user.email
      },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.status(201).json({
      token,
      user: safeUser(user)
    });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    console.error(e);

    res.status(500).json({
      message: "Could not create the account."
    });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body?.email || "")
    .trim()
    .toLowerCase();

  const password = String(req.body?.password || "");

  const user = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email);

  if (
    !user ||
    !(await bcrypt.compare(password, user.password_hash))
  ) {
    return res.status(401).json({
      message: "Invalid email or password."
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email
    },
    JWT_SECRET,
    { expiresIn: "8h" }
  );

  res.json({
    token,
    user: safeUser(user)
  });
});

// Current authenticated user
app.get("/api/auth/me", auth(), (req, res) => {
  const user = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(req.user.id);

  if (!user) {
    return res.status(404).json({
      message: "Account not found."
    });
  }

  res.json({
    user: safeUser(user)
  });
});

// Get profile
app.get("/api/profile", auth(), (req, res) => {
  const user = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(req.user.id);

  if (!user) {
    return res.status(404).json({
      message: "Account not found."
    });
  }

  res.json({
    user: safeUser(user)
  });
});

// Update profile
app.put("/api/profile", auth(), (req, res) => {
  const {
    name,
    programme = "",
    campus = "",
    bio = ""
  } = req.body || {};

  const cleanName = String(name || "")
    .trim()
    .replace(/\s+/g, " ");

  const cleanProgramme = String(programme)
    .trim()
    .replace(/\b([a-zà-öø-ÿ])/g, (_, c) =>
      c.toUpperCase()
    );

  if (!cleanName) {
    return res.status(400).json({
      message: "Name cannot be empty."
    });
  }

  if (!/^[A-ZÀ-ÖØ-Ý]/.test(cleanName)) {
    return res.status(400).json({
      message: "Full name must start with an uppercase letter."
    });
  }

  db.prepare(
    "UPDATE users SET name=?, programme=?, campus=?, bio=? WHERE id=?"
  ).run(
    cleanName,
    cleanProgramme,
    String(campus).trim(),
    String(bio).trim().slice(0, 500),
    req.user.id
  );

  const user = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(req.user.id);

  res.json({
    user: safeUser(user)
  });
});

app.use('/api', sprint2Routes(auth(), adminOnly));
app.use('/api', sprint3Routes(auth(), adminOnly));

const resourceId = (value) => {
  const id = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0 ? id : null;
};

app.get("/api/favourites", auth(), (req, res) => {
  const listings = db.prepare(`
    SELECT a.* FROM favourites f
    JOIN accommodation a ON a.id = f.accommodation_id
    WHERE f.user_id = ? AND a.archived=0
    ORDER BY f.created_at DESC, a.id DESC
  `).all(req.user.id);
  res.json(listings.map(listing));
});

app.put("/api/favourites/:id", auth(), (req, res) => {
  const id = resourceId(req.params.id);
  if (!id) return res.status(400).json({message: "Invalid accommodation ID."});
  if (!db.prepare("SELECT id FROM accommodation WHERE id=? AND archived=0").get(id)) {
    return res.status(404).json({message: "Accommodation not found."});
  }
  db.prepare("INSERT OR IGNORE INTO favourites (user_id, accommodation_id) VALUES (?, ?)").run(req.user.id, id);
  res.json({saved: true});
});

app.delete("/api/favourites/:id", auth(), (req, res) => {
  const id = resourceId(req.params.id);
  if (!id) return res.status(400).json({message: "Invalid accommodation ID."});
  db.prepare("DELETE FROM favourites WHERE user_id=? AND accommodation_id=?").run(req.user.id, id);
  res.json({saved: false});
});

// Notifications — student
// Every read and write is scoped by recipient_id in the SQL itself, so one
// student can neither see nor touch another's messages.
const senderName = (name) => name || "A platform administrator";
app.get(
  "/api/notifications",
  auth(),
  (req, res) => {
    // LEFT JOIN: sender_id is nullable, so a deleted administrator must not
    // take the students' messages with it.
    const rows = db.prepare(`
      SELECT n.id, b.title, b.description, b.created_at, n.read_at, b.inquiry_id, b.kind, u.name AS sender
      FROM notifications n
      JOIN notification_batches b ON b.id = n.batch_id
      LEFT JOIN users u ON u.id = b.sender_id
      WHERE n.recipient_id = ?
      ORDER BY b.created_at DESC, b.id DESC
    `).all(req.user.id);
    res.json(rows.map((row) => ({...row, sender: senderName(row.sender)})));
  }
);
app.put(
  "/api/notifications/:id/read",
  auth(),
  (req, res) => {
    const id = resourceId(req.params.id);
    if (!id) return res.status(400).json({message: "Invalid notification ID."});
    db
      .prepare("UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id=? AND recipient_id=? AND read_at IS NULL")
      .run(id, req.user.id);
    // A repeat call changes no rows, so `changes` cannot tell "already read"
    // from "not yours". Ask separately, and answer a stranger's id exactly as
    // an unknown one.
    const own = db.prepare("SELECT id FROM notifications WHERE id=? AND recipient_id=?").get(id, req.user.id);
    if (!own) return res.status(404).json({message: "Notification not found."});
    res.json({read: true});
  }
);
// Notifications — administrator
// The sender comes from the verified token and the recipients from a filter the
// administrator applied, so these do not fit the generated CRUD loop in sprint2.js.
const notificationText = (value) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text && text.length <= 5000 ? text : null;
};
app.get(
  "/api/admin/students",
  auth(),
  adminOnly,
  (_req, res) => {
    res.json(
      db
        .prepare("SELECT id, name, email, programme, campus FROM users WHERE role='student' ORDER BY name")
        .all()
    );
  }
);
app.get(
  "/api/admin/notifications",
  auth(),
  adminOnly,
  (_req, res) => {
    const batches = db.prepare(`
      SELECT b.id, b.title, b.description, b.created_at, u.name AS sender,
        (SELECT COUNT(*) FROM notifications n WHERE n.batch_id = b.id) AS recipients,
        (SELECT COUNT(*) FROM notifications n WHERE n.batch_id = b.id AND n.read_at IS NOT NULL) AS "read"
      FROM notification_batches b
      LEFT JOIN users u ON u.id = b.sender_id
      WHERE b.kind = 'direct'
      ORDER BY b.id DESC
    `).all();
    res.json(batches.map((b) => ({...b, sender: senderName(b.sender)})));
  }
);
app.post(
  "/api/admin/notifications",
  auth(),
  adminOnly,
  (req, res) => {
    const title = notificationText(req.body?.title);
    const description = notificationText(req.body?.description);
    if (!title || !description) {
      return res.status(400).json({
        message: "Enter a title and a description of up to 5000 characters."
      });
    }
    if (!Array.isArray(req.body?.recipientIds) || req.body.recipientIds.length === 0) {
      return res.status(400).json({
        message: "Select at least one student."
      });
    }
    const parsed = req.body.recipientIds.map(resourceId);
    if (parsed.some((id) => id === null)) {
      return res.status(400).json({
        message: "One or more recipients are not valid."
      });
    }
    // Duplicates would pass validation and then violate UNIQUE (batch_id,
    // recipient_id) inside the transaction, surfacing as a 500.
    const recipientIds = [...new Set(parsed)];
    const students = db
      .prepare(`SELECT COUNT(*) AS count FROM users WHERE role='student' AND id IN (${recipientIds.map(() => "?").join(",")})`)
      .get(...recipientIds).count;
    if (students !== recipientIds.length) {
      return res.status(400).json({
        message: "One or more recipients are not students."
      });
    }
    const send = db.transaction(() => {
      const batchId = db
        .prepare("INSERT INTO notification_batches (sender_id,title,description) VALUES (?,?,?)")
        .run(req.user.id, title, description).lastInsertRowid;
      const copy = db.prepare("INSERT INTO notifications (batch_id,recipient_id) VALUES (?,?)");
      for (const recipientId of recipientIds) copy.run(batchId, recipientId);
      return Number(batchId);
    });
    res.status(201).json({
      id: send(),
      recipients: recipientIds.length
    });
  }
);
app.delete(
  "/api/admin/notifications/:id",
  auth(),
  adminOnly,
  (req, res) => {
    const id = resourceId(req.params.id);
    if (!id) return res.status(400).json({message: "Invalid notification ID."});
    const removed = db.prepare("DELETE FROM notification_batches WHERE id=? AND kind='direct'").run(id).changes;
    if (!removed) return res.status(404).json({message: "Notification not found."});
    res.json({message: "Notification retracted."});
  }
);

// Admin summary
app.get(
  "/api/admin/summary",
  auth(),
  adminOnly,
  (_req, res) => {
    const users = db
      .prepare("SELECT COUNT(*) AS count FROM users")
      .get().count;

    const listings = db
      .prepare("SELECT COUNT(*) AS count FROM accommodation")
      .get().count;

    res.json({
      users,
      listings
    });
  }
);

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(500).json({
    message: "Unexpected server error."
  });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `OuterHeaven API listening on http://localhost:${PORT}`
  );
});
