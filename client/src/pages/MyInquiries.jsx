import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, House, MessageSquare, RefreshCw, Search } from 'lucide-react';
import { request } from '../api';
import AccommodationPhoto from '../components/AccommodationPhoto';
import PageHero from '../components/layout/PageHero';
import InquiryConversation, { displayDate, InquiryStatus } from '../components/InquiryConversation';

const filters = [['all','All'],['active','Active'],['answered','Answered'],['handled','Resolved']];
const matchesStatus = (row, filter) => filter === 'all' || (filter === 'active' ? row.status !== 'handled' : row.status === filter);
const latestMessage = row => row.messages?.[row.messages.length - 1];

function Thumbnail({item}) {
  return <div className="inquiry-thumbnail" aria-hidden="true">{item ? <AccommodationPhoto item={item}/> : <div className="inquiry-photo-placeholder"><House size={24}/></div>}</div>;
}

export default function MyInquiries({ id, navigate, housing = [] }) {
  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [revision,setRevision] = useState(0);
  const [filter,setFilter] = useState('all');
  const [query,setQuery] = useState('');
  const [loadedFor,setLoadedFor] = useState(null);
  const viewKey = id || 'list';
  const ready = loadedFor === viewKey && !loading;
  const visible = rows.filter(r => matchesStatus(r,filter) && String(r.accommodation_title || '').toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    request(id ? `/inquiries/${id}` : '/inquiries')
      .then(data => { if(active) setRows(id ? [data] : data); })
      .catch(e => { if(active) { setError(e.message); setRows([]); } })
      .finally(() => { if(active) { setLoadedFor(viewKey); setLoading(false); } });
    return () => { active = false; };
  },[id,revision,viewKey]);
  const refresh = () => setRevision(r => r+1);
  const row = ready && id ? rows[0] : null;

  return <>
    <PageHero
      kicker="ACCOMMODATION / STUDENT SUPPORT"
      title={id ? <>Your inquiry <em>conversation.</em></> : <>My <em>inquiries.</em></>}
      subtitle={id ? 'Read replies from the student support team and continue your conversation.' : 'Track your accommodation requests, check their status and read replies from the student support team.'}
    />
    <section className="section content-section inquiry-workspace">
    {id ? <button className="inquiry-back" onClick={() => navigate('inquiries')}><ArrowLeft size={17}/> Back to My Inquiries</button> : null}
    <header className="directory-heading">
      <div>
        <div className="section-kicker">{id ? 'YOUR MESSAGES' : 'YOUR ACCOMMODATION REQUESTS'}</div>
        <h2>{id ? 'Conversation history' : 'Your inquiries'}</h2>
      </div>
      <button className="btn btn-outline" disabled={!ready} onClick={refresh}><RefreshCw size={16}/> Refresh</button>
    </header>
    {!id && <div className="inquiry-toolbar">
      <div className="s2-tabs inquiry-status-tabs" role="group" aria-label="Filter inquiries by status">
        {filters.map(([value,label]) => <button key={value} type="button" aria-pressed={filter===value} className={'btn '+(filter===value?'btn-primary':'btn-outline')} onClick={()=>setFilter(value)}>{label}{ready&&!error&&<span>{rows.filter(r=>matchesStatus(r,value)).length}</span>}</button>)}
      </div>
      <label className="inquiry-search"><Search size={17} aria-hidden="true"/><input aria-label="Search accommodation" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search accommodation"/></label>
    </div>}
    {!ready ? <div className="s2-panel polished-empty" role="status">Loading inquiries…</div> : error ? <div className="s2-panel polished-empty"><p className="s2-error" role="alert">{error}</p><button className="btn btn-outline" onClick={refresh}>Try again</button></div> : id ? row && <article className="s2-panel inquiry-detail-card">
      <div className="inquiry-detail-header"><Thumbnail item={housing.find(h=>h.id===row.accommodation_id)}/><div className="inquiry-title-block"><h2>{row.accommodation_title}</h2><p className="s3-meta">Updated {displayDate(row.updated_at)}</p><InquiryStatus status={row.status}/></div>{row.accommodation_id && housing.some(h=>h.id===row.accommodation_id) && <button className="btn btn-outline" onClick={()=>navigate(`housing/${row.accommodation_id}`)}>View accommodation <ArrowRight size={15}/></button>}</div>
      <InquiryConversation key={row.id} row={row} onUpdate={updated=>setRows(old=>old.map(x=>x.id===updated.id?updated:x))}/>
    </article> : visible.length === 0 ? <div className="s2-panel polished-empty"><MessageSquare size={32}/><h3>{rows.length?'No matching inquiries.':'No inquiries yet'}</h3><p>{rows.length?'Try a different search or status.':'Send an inquiry from an accommodation listing to start a conversation.'}</p><button className="btn btn-primary" onClick={rows.length?()=>{setFilter('all');setQuery('')}:()=>navigate('housing')}>{rows.length?'Clear filters':'Browse accommodation'}</button></div> : <div className="inquiry-summary-list">
      {visible.map(row=>{const latest=latestMessage(row);return <article className="inquiry-summary" key={row.id}>
        <Thumbnail item={housing.find(h=>h.id===row.accommodation_id)}/>
        <div className="inquiry-summary-content"><div className="inquiry-summary-heading"><h2>{row.accommodation_title}</h2><InquiryStatus status={row.status}/></div><p className="inquiry-preview"><strong>{latest?.sender_role==='admin'?'Administrator: ':'You: '}</strong>{latest?.message || row.message}</p><span className="s3-meta">Updated {displayDate(row.updated_at)}</span></div>
        <button className="btn btn-outline inquiry-open" onClick={()=>navigate(`inquiries/${row.id}`)}>View conversation <ArrowRight size={16}/></button>
      </article>})}
    </div>}
    </section>
  </>;
}
