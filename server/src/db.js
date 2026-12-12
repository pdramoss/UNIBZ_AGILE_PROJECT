import defaults from "./universityDefaults.js";
import { campusCatalog } from "./campusDefaults.js";
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dataDir = path.resolve("data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, "outerheaven.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student','admin')),
  programme TEXT DEFAULT '',
  campus TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS accommodation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  price TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  source_note TEXT NOT NULL DEFAULT 'Demo listing — verify availability and price independently'
);
CREATE TABLE IF NOT EXISTS favourites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  accommodation_id INTEGER NOT NULL REFERENCES accommodation(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, accommodation_id)
);
`);

export default db;

// Sprint 2 additive migration; existing accounts and listings remain intact.
if (!db.prepare('PRAGMA table_info(accommodation)').all().some(c=>c.name==='contact')) db.exec("ALTER TABLE accommodation ADD COLUMN contact TEXT NOT NULL DEFAULT ''");
db.exec(`CREATE TABLE IF NOT EXISTS university_information (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL, location TEXT DEFAULT '', url TEXT DEFAULT '', image TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS announcements (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY);`);
db.transaction(()=>{
  if(db.prepare('SELECT name FROM migrations WHERE name=?').get('sprint2-content')) return;
  const add=db.prepare('INSERT INTO university_information(category,title,description,location,url,image) VALUES (?,?,?,?,?,?)');
  for(const f of defaults.faculties) add.run('Faculty',f.name,f.focus,f.campus,'','');
  for(const c of campusCatalog) add.run('Campus',c.name,c.detail,c.tags,c.officialUrl,c.image);
  add.run('Student resources','Admissions and applications','Find programme-specific admission requirements and application deadlines.','','https://www.unibz.it/en/applicants/','');
  add.run('Student resources','Services for students','Explore university services and practical information.','','https://www.unibz.it/en/','');
  add.run('Student resources','Study and campus resources','Find official study information, contacts and procedures.','','https://www.unibz.it/en/','');
  db.prepare('INSERT INTO migrations VALUES (?)').run('sprint2-content');
})();

// Sprint 3 additive migration; a send owns the message, one row per recipient owns delivery.
db.exec(`CREATE TABLE IF NOT EXISTS notification_batches (id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL, title TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, batch_id INTEGER NOT NULL REFERENCES notification_batches(id) ON DELETE CASCADE, recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, read_at TEXT, UNIQUE (batch_id, recipient_id));`);
