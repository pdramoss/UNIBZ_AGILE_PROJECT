import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from './db.js';
const email=(process.env.ADMIN_EMAIL||'admin@outerheaven.local').toLowerCase();
const password=process.env.ADMIN_PASSWORD||'Admin123!';
if(!db.prepare('SELECT id FROM users WHERE email=?').get(email)) db.prepare('INSERT INTO users(name,email,password_hash,role) VALUES (?,?,?,?)').run('OuterHeaven Administrator',email,bcrypt.hashSync(password,12),'admin');
db.transaction(()=>{
 if(db.prepare('SELECT name FROM migrations WHERE name=?').get('demo-listings')) return;
 if(!db.prepare('SELECT COUNT(*) AS n FROM accommodation').get().n){
 const add=db.prepare('INSERT INTO accommodation(title,location,price,type,description) VALUES (?,?,?,?,?)');
 add.run('Shared room near Bolzano centre','Bolzano / Bozen','€450 / month','Shared room','Illustrative student accommodation example. Verify details independently.');
 add.run('Single room in shared flat','Bolzano / Bozen','€580 / month','Single room','Illustrative example. Availability and utilities are not verified.');
 add.run('Student room near Brixen campus','Bressanone / Brixen','€520 / month','Single room','Illustrative example. Check commute, contract and price directly.');
 }
 db.prepare('INSERT INTO migrations VALUES (?)').run('demo-listings');
})();
const studentEmail=process.env.DEMO_STUDENT_EMAIL||'outerheaven_student_001@yopmail.com';
const studentPassword=process.env.DEMO_STUDENT_PASSWORD||'Goku123!';
if(!db.prepare('SELECT id FROM users WHERE email=?').get(studentEmail)) db.prepare('INSERT INTO users(name,email,password_hash,role,programme,campus) VALUES (?,?,?,?,?,?)').run('Akira Toriyama',studentEmail,bcrypt.hashSync(studentPassword,12),'student','','');
console.log('Seed complete. Administrator:',email,'| Demo student:',studentEmail);
