import React, { useState } from 'react';
import { request } from '../api';

export default function InquiryForm({ item, user, authReady, openAuth, navigate }) {
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  if (!authReady) return null;
  if (user?.role === 'admin') return null;
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError(''); setNotice('');
    if (!message.trim()) { setError('Enter a message before sending your inquiry.'); return; }
    setBusy(true);
    try {
      const result = await request('/inquiries',{method:'POST',body:JSON.stringify({accommodationId:item.id,message})});
      setMessage(''); setNotice(result.message);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section className="s2-panel s3-inquiry-form">
    <h2>Send an accommodation inquiry</h2>
    <p>Ask for more information about this listing. This sends your message to the platform administrators, not directly to the accommodation provider. Use the official provider link for bookings and live availability.</p>
    {!user ? <button className="btn btn-primary" onClick={openAuth}>Sign in to send an inquiry</button> : <form className="s2-form" onSubmit={submit}>
      <label>Your message<textarea required maxLength={2000} value={message} disabled={busy} onChange={e=>{setMessage(e.target.value);setNotice('');setError('');}} placeholder="Hello, is this accommodation still available?"/></label>
      <small>{message.length}/2000 characters</small>
      {error && <p className="s2-error" role="alert">{error}</p>}
      {notice && <p role="status" className="s3-success">{notice}</p>}
      <div className="s2-tabs"><button className="btn btn-primary" disabled={busy}>{busy?'Sending…':'Send inquiry'}</button><button type="button" className="btn btn-outline" onClick={()=>navigate('inquiries')}>My inquiries</button></div>
    </form>}
  </section>;
}
