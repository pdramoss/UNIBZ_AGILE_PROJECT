import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from './db.js';
import {accommodationCatalog} from './accommodationCatalog.js';
const email=(process.env.ADMIN_EMAIL||'admin@outerheaven.local').toLowerCase();
const password=process.env.ADMIN_PASSWORD||'Admin123!';
if(!db.prepare('SELECT id FROM users WHERE email=?').get(email)) db.prepare('INSERT INTO users(name,email,password_hash,role) VALUES (?,?,?,?)').run('OuterHeaven Administrator',email,bcrypt.hashSync(password,12),'admin');
db.transaction(()=>{
 if(db.prepare('SELECT name FROM migrations WHERE name=?').get('real-accommodation-catalog-v2'))return;
 db.prepare("UPDATE accommodation SET archived=1 WHERE title IN ('Shared room near Bolzano centre','Single room in shared flat','Student room near Brixen campus') AND (description LIKE 'Illustrative%' OR source_note LIKE 'Demo listing%')").run();
 const fields=['title','location','price','type','description','contact','source_url','image','photo_credit','source_note','price_kind','price_url','price_basis'];
 const add=db.prepare(`INSERT INTO accommodation(${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})`);
 for(const row of accommodationCatalog){
   const existing=db.prepare('SELECT id FROM accommodation WHERE title=? AND source_url=?').get(row.title,row.source_url);
   if(!existing) add.run(...fields.map(f=>row[f]));
   else db.prepare(`UPDATE accommodation SET ${fields.slice(2).map(f=>f+'=?').join(',')} WHERE id=?`).run(...fields.slice(2).map(f=>row[f]),existing.id);
 }
 db.prepare('INSERT INTO migrations VALUES (?)').run('real-accommodation-catalog-v2');
})();
const studentEmail=(process.env.DEMO_STUDENT_EMAIL||'outerheaven_student_001@yopmail.com').toLowerCase();
const studentPassword=process.env.DEMO_STUDENT_PASSWORD||'Goku123!';
if(!db.prepare('SELECT id FROM users WHERE email=?').get(studentEmail)) db.prepare('INSERT INTO users(name,email,password_hash,role,programme,campus) VALUES (?,?,?,?,?,?)').run('Akira Toriyama',studentEmail,bcrypt.hashSync(studentPassword,12),'student','','');
console.log('Seed complete. Administrator:',email,'| Demo student:',studentEmail);
