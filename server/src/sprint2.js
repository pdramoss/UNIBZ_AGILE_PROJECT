import express from 'express';
import db from './db.js';
import defaults from './universityDefaults.js';

const fields = {
  accommodation: ['title','location','price','type','description','contact','source_note'],
  university: ['category','title','description','location','url','image'],
  announcements: ['title','description']
};
const tables = {accommodation:'accommodation', university:'university_information', announcements:'announcements'};
const priceValue = value => {
  const match = String(value).trim().match(/^(?:€\s*)?(\d+(?:[.,]\d{1,2})?)(?:\s*€)?(?:\s*\/\s*month)?$/i);
  return match ? Number(match[1].replace(',','.')) : NaN;
};
export const listing = row => ({...row, sourceNote:row.source_note, monthlyPrice:priceValue(row.price)});
export default function sprint2Routes(auth, adminOnly) {
  const router = express.Router();
  router.get('/universities', (_req,res) => {
    const information = db.prepare('SELECT * FROM university_information ORDER BY id').all();
    res.json({...defaults, information, faculties:information.filter(x=>x.category==='Faculty').map(x=>({name:x.title,campus:x.location,focus:x.description}))});
  });
  router.get('/accommodation', (req,res) => {
    const {location='', min='', max=''} = req.query;
    const low = min === '' ? 0 : Number(min), high = max === '' ? Infinity : Number(max);
    if (!Number.isFinite(low) || low<0 || (max!=='' && !Number.isFinite(high)) || high<low) return res.status(400).json({message:'Enter a valid price range.'});
    res.json(db.prepare('SELECT * FROM accommodation ORDER BY id').all().map(listing).filter(x=>x.location.toLowerCase().includes(String(location).trim().toLowerCase()) && x.monthlyPrice>=low && x.monthlyPrice<=high));
  });
  router.get('/accommodation/:id', (req,res)=>{
    const row=db.prepare('SELECT * FROM accommodation WHERE id=?').get(req.params.id);
    return row ? res.json(listing(row)) : res.status(404).json({message:'Accommodation not found.'});
  });
  router.get('/announcements', (_req,res)=>res.json(db.prepare('SELECT * FROM announcements ORDER BY id DESC').all()));
  for (const [resource,table] of Object.entries(tables)) {
    const keys=fields[resource];
    const validate = body => {
      const data=Object.fromEntries(keys.map(k=>[k,typeof body?.[k]==='string'||typeof body?.[k]==='number'?String(body[k]).trim():'']));
      const required=resource==='accommodation'?['title','location','price','type','description']:resource==='university'?['category','title','description']:['title','description'];
      if(required.some(k=>!data[k]) || keys.some(k=>data[k].length>5000)) throw new Error('Complete all required fields (maximum 5000 characters).');
      if(resource==='accommodation') {
        const price=priceValue(data.price);
        if(!Number.isFinite(price)||price<0) throw new Error('Enter a valid monthly price.');
        data.price=`€${price.toFixed(2)} / month`;
        data.source_note ||= 'Availability and price must be verified independently.';
      }
      if(resource==='university' && data.url && !/^https?:\/\//i.test(data.url)) throw new Error('Use an HTTP or HTTPS resource URL.');
      if(resource==='university' && data.image && !/^\/assets\/campuses\/[\w.-]+\.jpg$/.test(data.image)) throw new Error('Use an existing campus image path.');
      return keys.map(k=>data[k]);
    };
    const base='/admin/'+resource;
    router.get(base,auth,adminOnly,(_req,res)=>res.json(db.prepare(`SELECT * FROM ${table} ORDER BY id`).all()));
    router.post(base,auth,adminOnly,(req,res)=>{
      let values; try {values=validate(req.body);} catch(e){return res.status(400).json({message:e.message});}
      const result=db.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')})`).run(...values);
      res.status(201).json({id:Number(result.lastInsertRowid)});
    });
    router.put(base+'/:id',auth,adminOnly,(req,res)=>{
      let values; try {values=validate(req.body);} catch(e){return res.status(400).json({message:e.message});}
      const result=db.prepare(`UPDATE ${table} SET ${keys.map(k=>k+'=?').join(',')} WHERE id=?`).run(...values,req.params.id);
      res.status(result.changes?200:404).json({message:result.changes?'Saved.':'Record not found.'});
    });
    router.delete(base+'/:id',auth,adminOnly,(req,res)=>{
      const result=db.prepare(`DELETE FROM ${table} WHERE id=?`).run(req.params.id);
      res.status(result.changes?200:404).json({message:result.changes?'Removed.':'Record not found.'});
    });
  }
  return router;
}
