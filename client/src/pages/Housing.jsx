import React, { useEffect, useState } from "react";
import { ArrowUpRight, House, ShieldCheck, MapPin } from "lucide-react";
import PageHero from "../components/layout/PageHero";
import FavouriteButton from "../components/FavouriteButton";

export default function Housing({items = [], navigate, favourites = false, savedIds = new Set(), busyIds = new Set(), favouritesLoading = false, onToggle}) {
  const [location,setLocation]=useState("");
  const [min,setMin]=useState("");
  const [max,setMax]=useState("");
  const invalid=min!=="" && max!=="" && Number(min)>Number(max);
  const filtered=invalid?[]:items.filter(x=>x.location.toLowerCase().includes(location.trim().toLowerCase()) && (min===""||x.monthlyPrice>=Number(min)) && (max===""||x.monthlyPrice<=Number(max)));
  return <>
    <PageHero kicker={favourites ? "YOUR SHORTLIST" : "SETTLE INTO SOUTH TYROL"} title={favourites ? <>Places worth <em>remembering.</em></> : <>Find a place to call <em>your own.</em></>} subtitle={favourites ? "All the places you saved, together in one place. Compare options and verify details with providers." : "Explore accommodation examples and remember to verify availability, contracts and prices directly with each provider."}/>
    <section className="section content-section">
      <div className="housing-alert"><ShieldCheck size={20}/><div><b>Important: verify every offer independently</b><p>Accommodation availability and prices change frequently. Listings may include illustrative examples. Verify details with the provider before making arrangements.</p></div></div>
      <div className="section-heading-row"><div><div className="section-kicker">{favourites ? "SAVED ACCOMMODATION" : "BROWSE ACCOMMODATION"}</div><h2>{favourites ? <>Your <em>favourites.</em></> : <>Accommodation <em>around unibz.</em></>}</h2></div><span className="count-pill">{filtered.length} LISTINGS</span></div>
      <div className="s2-panel s2-filters"><label>Location<input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Bolzano, Bressanone…"/></label><label>Minimum price (€)<input type="number" min="0" value={min} onChange={e=>setMin(e.target.value)}/></label><label>Maximum price (€)<input type="number" min="0" value={max} onChange={e=>setMax(e.target.value)}/></label><button className="btn btn-outline" onClick={()=>{setLocation("");setMin("");setMax("")}}>Reset filters</button></div>{invalid&&<p role="alert">Minimum price must not exceed maximum price.</p>}<div className="housing-grid">
        {filtered.length === 0 ? (
          <div className="housing-empty"><House size={30}/><h3>{favourites && items.length === 0 ? "No favourites yet" : "No matching accommodation"}</h3><p>{favourites && items.length === 0 ? "Browse accommodation and tap the heart to save places here." : "Try changing or clearing your filters."}</p>{favourites && items.length === 0 && <button className="btn btn-primary" onClick={() => navigate("housing")}>Browse accommodation</button>}</div>
        ) : filtered.map((item,i)=>(
          <article className="housing-card" key={item.id}>
            <div className={`housing-image housing-${(i%3)+1}`}>
              <span>ACCOMMODATION</span><House size={46}/>
              <small className="housing-photo-caption">Illustrative accommodation image</small>
            </div>
            <div className="housing-body">
              <div className="housing-meta"><span className="housing-type">{item.type || "Accommodation"}</span><span><MapPin size={13}/>{item.location}</span></div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <div className="housing-bottom"><strong>{item.price}</strong><FavouriteButton item={item} saved={savedIds.has(item.id)} busy={favouritesLoading || busyIds.has(item.id)} onToggle={onToggle}/></div>
              <p className="housing-demo-note">{item.sourceNote || "Demo data — availability and price have not been verified."}</p>
            <button className="btn btn-primary" onClick={()=>navigate(`housing/${item.id}`)}>View details</button></div>
          </article>
        ))}
      </div>
      {!favourites && <div className="official-housing"><div><div className="section-kicker light">USEFUL RESOURCES</div><h2>Start with the <em>right sources.</em></h2><p>Use official university information to understand student services and accommodation guidance. Always verify listing details independently.</p></div><div className="official-links"><a href="https://www.unibz.it/en/" target="_blank" rel="noreferrer">unibz official website <ArrowUpRight size={16}/></a><a href="https://www.unibz.it/en/applicants/international/" target="_blank" rel="noreferrer">International student information <ArrowUpRight size={16}/></a></div></div>}
    </section>
  </>;
}
