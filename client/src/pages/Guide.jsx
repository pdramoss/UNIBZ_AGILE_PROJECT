import React, { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, Mail, ExternalLink, Plane, House, FileText, HeartPulse, TrainFront, GraduationCap } from "lucide-react";
import PageHero from "../components/layout/PageHero";

export default function Guide() {
  const steps = [
    ["Before applying","Check the programme page, admission requirements, deadlines and language requirements for your chosen course."],
    ["Understand the languages","Review the language requirements of your specific programme. Teaching language can differ between courses."],
    ["Plan accommodation early","Student housing in South Tyrol can be limited. Start researching early and confirm current availability directly."],
    ["Plan your arrival","Check transport connections, travel documents, insurance and the dates of any welcome or orientation activities."],
    ["Ask the right office","Use the official unibz contact pages for admissions, student services and international mobility questions."]
  ];
  const topics = [
    {title:'Before arrival', icon:Plane, text:'Check your admission, language requirements, enrolment and travel documents. International students should confirm entry requirements for their nationality with the relevant authorities.', link:'https://www.unibz.it/en/applicants/', label:'Applicant information'},
    {title:'Accommodation', icon:House, text:'Explore the housing directory, check eligibility and ask the provider about rent, deposit, utilities and availability before making a commitment.', link:'https://diritto-allo-studio.provincia.bz.it/it/alloggi-studenti', label:'Provincial student housing'},
    {title:'Administrative procedures', icon:FileText, text:'Check whether you need a codice fiscale or residence permit. Prepare documents and confirm applicable procedures with the official authorities and international student support.', link:'https://www.unibz.it/en/applicants/international/', label:'International student information'},
    {title:'Health and insurance', icon:HeartPulse, text:'Arrange appropriate health coverage before arrival and check which documents are needed for access to health services. Requirements may vary depending on your situation.', link:'https://www.unibz.it/en/applicants/international/', label:'International student information'},
    {title:'Public transport', icon:TrainFront, text:'Plan journeys between your accommodation and campus. Check local bus and train routes, student pass eligibility, fares and validation rules before travelling.', link:'https://www.suedtirolmobil.info/en/', label:'South Tyrol mobility'},
    {title:'Student life', icon:GraduationCap, text:'Explore campus services, orientation, library access, language learning and student activities. Use official university contacts to check current services and events.', link:'https://www.unibz.it/en/', label:'Official university website'}
  ];
  return <><PageHero kicker="A PRACTICAL STARTING POINT" title={<>A little preparation.<br/><em>A smoother arrival.</em></>} subtitle="A simple checklist for students who are considering unibz or preparing to move to South Tyrol."/>
    <section className="section content-section">
      <div className="guide-layout"><div><div className="section-kicker">YOUR FIRST CHECKLIST</div><h2>Take it one <em>step at a time.</em></h2><p className="muted large">You do not need to figure everything out in one day. Start with the essentials and use official university pages to confirm details.</p><a className="btn btn-primary" href="https://www.unibz.it/en/applicants/" target="_blank" rel="noreferrer">Official applicant information <ExternalLink size={16}/></a></div>
        <div className="checklist">{steps.map(([title,desc],i)=><div className="check-row" key={title}><span className="check-index">0{i+1}</span><div><h3>{title}</h3><p>{desc}</p></div><CheckCircle2 size={19}/></div>)}</div></div>
      <div className="section-heading-row guide-topics-heading"><h2>Explore student essentials</h2></div><div className="guide-topics">{topics.map(({title,icon:Icon,text,link,label})=><article key={title} className="s2-panel guide-topic"><Icon size={25}/><h3>{title}</h3><p>{text}</p><a href={link} target="_blank" rel="noreferrer" className="text-link">{label}<ArrowUpRight size={15}/></a></article>)}</div>
      <div className="help-card"><div className="help-icon"><Mail size={23}/></div><div><h3>Not sure where to ask?</h3><p>For programme and application questions, start with the official unibz applicant and advisory-service pages. For exchange mobility, consult the International Relations Office.</p></div><a href="https://www.unibz.it/en/applicants/international/" target="_blank" rel="noreferrer">Find official contacts <ArrowUpRight size={16}/></a></div>
    </section>
  </>;
}
