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
  source_note TEXT NOT NULL DEFAULT 'Verify availability and price independently'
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

// Sprint 3: additive migration. Keep inquiry history if a listing is removed.
db.exec(`
CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  accommodation_id INTEGER REFERENCES accommodation(id) ON DELETE SET NULL,
  accommodation_title TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','handled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS inquiries_user_idx ON inquiries(user_id, id);
CREATE TABLE IF NOT EXISTS inquiry_notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TEXT
);
CREATE INDEX IF NOT EXISTS inquiry_notifications_user_idx ON inquiry_notifications(user_id, id);
`);

// Sprint 3 refinement: additive migration, preserving existing inquiries and announcements.
const addColumn = (table, name, definition) => {
  if (!db.prepare(`PRAGMA table_info(${table})`).all().some(c=>c.name===name))
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
};
addColumn('inquiries','stage',"TEXT CHECK(stage IN ('pending','in_progress','answered','handled'))");
for (const name of ['image','source_url','photo_credit','price_kind','price_url','price_basis']) addColumn('accommodation',name,"TEXT NOT NULL DEFAULT ''");
addColumn('accommodation','archived','INTEGER NOT NULL DEFAULT 0');
db.exec(`CREATE TABLE IF NOT EXISTS inquiry_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK(sender_role IN ('student','admin')),
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS inquiry_messages_idx ON inquiry_messages(inquiry_id,id);`);
// Collapse previously unread duplicate notifications; read history is preserved.
db.transaction(()=>{
  db.exec(`DELETE FROM inquiry_notifications WHERE read_at IS NULL AND id NOT IN
    (SELECT MAX(id) FROM inquiry_notifications WHERE read_at IS NULL GROUP BY user_id,inquiry_id);
    CREATE UNIQUE INDEX IF NOT EXISTS inquiry_one_unread ON inquiry_notifications(user_id,inquiry_id) WHERE read_at IS NULL;`);
})();

// US-14 (Pedro, b158b7d) + US-15: one shared notification store.
db.exec(`CREATE TABLE IF NOT EXISTS notification_batches (id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL, title TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, batch_id INTEGER NOT NULL REFERENCES notification_batches(id) ON DELETE CASCADE, recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, read_at TEXT, UNIQUE (batch_id, recipient_id));`);
addColumn('notification_batches','inquiry_id','INTEGER REFERENCES inquiries(id) ON DELETE CASCADE');
addColumn('notification_batches','kind',"TEXT NOT NULL DEFAULT 'direct'");
db.exec('CREATE INDEX IF NOT EXISTS notification_inquiry_idx ON notification_batches(inquiry_id,kind)');
db.transaction(()=>{
  if(db.prepare('SELECT name FROM migrations WHERE name=?').get('unified-notifications-v1'))return;
  const batch=db.prepare("INSERT INTO notification_batches(title,description,created_at,inquiry_id,kind) VALUES ('Accommodation inquiry updated',?,?,?,'inquiry')");
  const deliver=db.prepare('INSERT INTO notifications(batch_id,recipient_id,read_at) VALUES (?,?,?)');
  for(const n of db.prepare('SELECT * FROM inquiry_notifications ORDER BY id').all()){
    const id=batch.run(n.message,n.created_at,n.inquiry_id).lastInsertRowid;
    deliver.run(id,n.user_id,n.read_at);
  }
  db.prepare('INSERT INTO migrations VALUES (?)').run('unified-notifications-v1');
})();
