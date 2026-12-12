import React, { useState } from "react";
import { BellRing, Mail, MailOpen } from "lucide-react";
import PageHero from "../components/layout/PageHero";

export default function Notifications({items = [], onOpen}) {
 const [openId,setOpenId] = useState(null);
 const toggle = item => {setOpenId(openId===item.id?null:item.id); if(!item.read_at) onOpen(item.id);};
 return <>
  <PageHero kicker="YOUR MESSAGES" title={<>Messages <em>for you.</em></>} subtitle="Notifications sent to you by platform administrators. Open one to read it in full."/>
  <section className="section content-section">
   {items.length===0 ? <div className="s2-panel"><BellRing size={28}/><h2>You have no notifications.</h2><p>Messages sent to you by an administrator will appear here.</p></div> :
    <div className="s2-table">{items.map(item => <article className={'s2-panel notification-card'+(item.read_at?'':' is-unread')} key={item.id}>
     <button className="notification-head" onClick={()=>toggle(item)} aria-expanded={openId===item.id}>
      <span className="notification-icon">{item.read_at ? <MailOpen size={18}/> : <Mail size={18}/>}</span>
      <span><strong>{item.title}</strong><span className="notification-meta">Sent by {item.sender} · {item.created_at.slice(0,10)}</span></span>
      {!item.read_at && <span className="notification-dot" aria-label="Unread"/>}
     </button>
     {openId===item.id && <p className="s2-description">{item.description}</p>}
    </article>)}</div>}
  </section>
 </>;
}
