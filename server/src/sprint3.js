import express from 'express';
import db from './db.js';
import { createInquiryNotification } from './inquiryNotifications.js';
const positiveId = value => {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const id=Number(value);
  return /^\d+$/.test(String(value)) && Number.isSafeInteger(id) && id>0 ? id:null;
};
const studentOnly=(req,res,next)=>req.user.role==='student'?next():res.status(403).json({message:'Student access required.'});
const stages=['pending','in_progress','answered','handled'];
const clean=value=>typeof value==='string'?value.trim():'';
const valid=value=>value.length>0&&value.length<=2000;
const find=db.prepare('SELECT * FROM inquiries WHERE id=?');
const own=db.prepare('SELECT * FROM inquiries WHERE id=? AND user_id=?');
const messages=db.prepare('SELECT id,sender_role,message,created_at FROM inquiry_messages WHERE inquiry_id=? ORDER BY id');
const serialize=row=>row?{...row,status:row.stage||row.status,messages:messages.all(row.id)}:null;
const statusOf=row=>row.stage||row.status;
const change=(id,status)=>db.prepare('UPDATE inquiries SET stage=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status,status==='handled'?'handled':'pending',id);
const append=db.prepare('INSERT INTO inquiry_messages(inquiry_id,sender_role,message) VALUES (?,?,?)');
const create=db.transaction((user,id,title,message)=>{
  const existing=db.prepare("SELECT id FROM inquiries WHERE user_id=? AND accommodation_id=? AND COALESCE(stage,status)<>'handled' ORDER BY id DESC LIMIT 1").get(user,id);
  if(existing)return {existing:existing.id};
  const row=db.prepare('INSERT INTO inquiries(user_id,accommodation_id,accommodation_title,message) VALUES (?,?,?,?)').run(user,id,title,message);
  return {inquiry:serialize(find.get(row.lastInsertRowid))};
});
const update=db.transaction((id,status,senderId)=>{
  const row=find.get(id);if(!row)return null;
  if(statusOf(row)!==status){change(id,status);createInquiryNotification(row,status,false,senderId);}
  return serialize(find.get(id));
});
const reply=db.transaction((id,user,role,message)=>{
  const row=role==='student'?own.get(id,user):find.get(id);
  if(!row)return {error:404};
  if(statusOf(row)==='handled')return {error:409};
  append.run(id,role,message);
  const status=role==='admin'?'answered':'pending';
  change(id,status);
  if(role==='admin')createInquiryNotification(row,status,true,user);
  return {inquiry:serialize(find.get(id))};
});
export default function sprint3Routes(auth,adminOnly){
  const router=express.Router();
  router.post('/inquiries',auth,studentOnly,(req,res)=>{
    const id=positiveId(req.body?.accommodationId),message=clean(req.body?.message);
    if(!id||!valid(message))return res.status(400).json({message:'Select a valid accommodation and enter a message (1–2000 characters).'});
    const listing=db.prepare('SELECT id,title FROM accommodation WHERE id=? AND archived=0').get(id);
    if(!listing)return res.status(404).json({message:'Accommodation not found or archived.'});
    const result=create(req.user.id,id,listing.title,message);
    if(result.existing)return res.status(409).json({message:'You already have an open inquiry for this accommodation. Continue it in My Inquiries.',inquiryId:result.existing});
    res.status(201).json({message:'Inquiry sent successfully',inquiry:result.inquiry});
  });
  router.get('/inquiries',auth,studentOnly,(req,res)=>res.json(db.prepare('SELECT * FROM inquiries WHERE user_id=? ORDER BY updated_at DESC,id DESC').all(req.user.id).map(serialize)));
  router.get('/inquiries/:id',auth,studentOnly,(req,res)=>{
    const id=positiveId(req.params.id);if(!id)return res.status(400).json({message:'Invalid inquiry ID.'});
    const row=serialize(own.get(id,req.user.id));return row?res.json(row):res.status(404).json({message:'Inquiry not found.'});
  });
  router.get('/admin/inquiries',auth,adminOnly,(_req,res)=>res.json(db.prepare('SELECT i.*,u.name AS student_name,u.email AS student_email FROM inquiries i JOIN users u ON u.id=i.user_id ORDER BY i.updated_at DESC,i.id DESC').all().map(serialize)));
  router.patch('/admin/inquiries/:id',auth,adminOnly,(req,res)=>{
    const id=positiveId(req.params.id),status=req.body?.status;
    if(!id||!stages.includes(status))return res.status(400).json({message:'Select a valid inquiry status.'});
    const row=find.get(id);if(!row)return res.status(404).json({message:'Inquiry not found.'});
    if(status==='answered'&&statusOf(row)!=='answered')return res.status(409).json({message:'Send a reply to mark the inquiry as answered.'});
    if(statusOf(row)==='handled'&&!['handled','pending'].includes(status))return res.status(409).json({message:'Reopen the inquiry before changing its status.'});
    if(statusOf(row)==='handled'&&status==='pending'&&row.accommodation_id&&db.prepare("SELECT id FROM inquiries WHERE user_id=? AND accommodation_id=? AND id<>? AND COALESCE(stage,status)<>'handled' LIMIT 1").get(row.user_id,row.accommodation_id,row.id))return res.status(409).json({message:'Another inquiry for this accommodation is already open. Continue that conversation instead.'});
    return res.json({message:'Inquiry status updated',inquiry:update(id,status,req.user.id)});
  });
  const replyHandler=role=>(req,res)=>{
    const id=positiveId(req.params.id),message=clean(req.body?.message);
    if(!id||!valid(message))return res.status(400).json({message:'Enter a valid message (1–2000 characters).'});
    const result=reply(id,req.user.id,role,message);
    if(result.error)return res.status(result.error).json({message:result.error===404?'Inquiry not found.':'This inquiry is resolved. Ask the administrator to reopen it.'});
    res.status(201).json({message:'Reply sent successfully',inquiry:result.inquiry});
  };
  router.post('/inquiries/:id/messages',auth,studentOnly,replyHandler('student'));
  router.post('/admin/inquiries/:id/messages',auth,adminOnly,replyHandler('admin'));
  return router;
}
