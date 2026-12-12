import React,{useEffect,useState} from 'react';
import {House} from 'lucide-react';
export default function AccommodationPhoto({item,detail=false}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[item.image]);
 return <figure className={detail?'listing-detail-figure':'housing-image real-photo'}>
 {item.image&&!failed?<img className={detail?'listing-detail-photo':''} src={item.image} alt={item.photo_credit||`${item.title} – provider gallery`} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<div className="listing-photo-fallback"><House size={36}/><span>Photo unavailable</span>{item.source_url&&<a href={item.source_url} target="_blank" rel="noreferrer">View official gallery</a>}</div>}
 {item.image&&!failed&&<figcaption className="housing-photo-caption">{item.photo_credit||'Provider photo'}</figcaption>}</figure>;
}
