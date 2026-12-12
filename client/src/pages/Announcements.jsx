import React,{useEffect,useState} from 'react';
import {Megaphone,Search} from 'lucide-react';
import PageHero from '../components/layout/PageHero';
import {request} from '../api';
export default function Announcements(){
 const [rows,setRows]=useState(null),[error,setError]=useState(''),[query,setQuery]=useState('');
 useEffect(()=>{let active=true;request('/announcements').then(x=>active&&setRows(x)).catch(e=>active&&setError(e.message));return()=>{active=false}},[]);
 const visible=(rows||[]).filter(a=>`${a.title} ${a.description}`.toLowerCase().includes(query.trim().toLowerCase()));
 return <><PageHero kicker="UNIVERSITY UPDATES" title={<>Stay <em>informed.</em></>} subtitle="Read the latest announcements published by platform administrators."/><section className="section content-section"><div className="section-heading-row"><h2>Latest announcements</h2></div>{rows?.length>0&&<div className="admin-search"><label><Search size={17}/><input aria-label="Search announcements" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search announcements…"/></label><span>{visible.length} updates</span></div>}{error?<p role="alert" className="s2-error">{error}</p>:!rows?<p role="status">Loading announcements…</p>:!visible.length?<div className="s2-panel polished-empty"><Megaphone size={30}/><h2>{rows.length?'No matching announcements.':'No announcements yet.'}</h2><p>{rows.length?'Try a different search.':'Updates published by platform administrators will appear here. Check back later.'}</p>{rows.length>0&&<button className="btn btn-outline" onClick={()=>setQuery('')}>Clear search</button>}</div>:<div className="s2-table">{visible.map(a=><article className="s2-panel announcement-card" key={a.id}><span className="section-kicker">{a.created_at.slice(0,10)}</span><h2>{a.title}</h2><p className="s2-description">{a.description}</p></article>)}</div>}</section></>;
}
