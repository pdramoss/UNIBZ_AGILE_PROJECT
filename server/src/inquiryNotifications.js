import db from './db.js';

// Called inside the inquiry transaction. One outstanding unread alert per inquiry;
// the full conversation remains in inquiry_messages. Never touch direct sends.
export function createInquiryNotification(inquiry, status, reply=false, senderId=null) {
  const label={pending:'pending',in_progress:'in progress',answered:'answered',handled:'resolved (handled)'}[status];
  const title=reply?'New accommodation reply':'Accommodation inquiry updated';
  const description=reply ? `You have a new reply about ${inquiry.accommodation_title}.` : `Your inquiry about ${inquiry.accommodation_title} is now ${label}.`;
  const existing=db.prepare(`SELECT b.id FROM notification_batches b JOIN notifications n ON n.batch_id=b.id
    WHERE b.kind='inquiry' AND b.inquiry_id=? AND n.recipient_id=? AND n.read_at IS NULL ORDER BY b.id DESC LIMIT 1`).get(inquiry.id,inquiry.user_id);
  if(existing){db.prepare('UPDATE notification_batches SET title=?,description=?,sender_id=?,created_at=CURRENT_TIMESTAMP WHERE id=?').run(title,description,senderId,existing.id);return;}
  const batch=db.prepare("INSERT INTO notification_batches(sender_id,title,description,inquiry_id,kind) VALUES (?,?,?,?,'inquiry')").run(senderId,title,description,inquiry.id).lastInsertRowid;
  db.prepare('INSERT INTO notifications(batch_id,recipient_id) VALUES (?,?)').run(batch,inquiry.user_id);
}
