// Pure functions shared by the browser and Node regression tests.
(function (root) {
  'use strict';
  const statuses = {unknown:'No reply yet',ok:'Checked in',help:'Help requested'};
  const minutes = [15,30,60,120,240,480];
  const clean = (s, max=30) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().replace(/\s+/g,' ').slice(0,max);
  function validate(item) {
    if (!item || typeof item!=='object' || !clean(item.name) ||
        !Object.hasOwn(statuses,item.status) || !Number.isSafeInteger(item.at) ||
        item.at < 0 || item.at > 8e15 || !minutes.includes(item.every) ||
        !Number.isSafeInteger(item.id) || item.id<1 ||
        !['Unknown','On','Off'].includes(item.heat)) throw Error('Invalid check-in record');
    return {id:item.id, name:clean(item.name), owner:clean(item.owner), status:item.status,
      heat:item.heat, every:item.every, at:item.at, note:clean(item.note,100)};
  }
  function load(raw) {
    const data=JSON.parse(raw);
    if(data?.version!==1 || !Array.isArray(data.people) || data.people.length>60)
      throw Error('Unknown board format');
    const people=data.people.map(validate);
    if(new Set(people.map(p=>p.id)).size!==people.length) throw Error('Duplicate records');
    return people;
  }
  function state(person, now) {
    const due=person.at+person.every*60000;
    const clockError=now<person.at;
    const reason=person.status==='help'?'Help requested':person.heat==='Off'?'Heat off':
      clockError?'Check device clock':person.status==='unknown'?'No reply yet':
      now>=due?'Check-in due':'Checked in';
    const rank=['Help requested','Heat off','Check device clock','No reply yet','Check-in due','Checked in'].indexOf(reason);
    return {reason,rank,due,clockError,waiting:rank!==5,urgent:rank<2};
  }
  function ordered(people,now) {
    return people.map(p=>({...p,...state(p,now)})).sort((a,b)=>a.rank-b.rank || a.due-b.due || a.id-b.id);
  }
  function relative(p,now) {
    if(p.clockError) return 'Time unverified';
    if(p.urgent) return 'Follow up now';
    if(p.status==='unknown') return 'Awaiting reply';
    const diff=p.due-now;
    if(diff===0) return 'Due now';
    if(diff<0 && diff>-60000) return 'Just due';
    return diff>0?'In '+Math.ceil(diff/60000)+' min':Math.floor(-diff/60000)+' min overdue';
  }
  function stamp(t) {
    return new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  }
  function handoff(people,now,withNotes=false) {
    const text=['Snowrelay · '+stamp(now),'Check-in list only. No calls or messages have been sent.'];
    for (const p of ordered(people,now)) {
      const next=p.waiting?'follow up':'next check '+stamp(p.due);
      text.push([p.name,p.reason,'heat '+p.heat.toLowerCase(),p.owner||'unassigned',next,'logged '+stamp(p.at),
        withNotes?p.note:''].filter(Boolean).join(' / '));
    }
    return text.join('\n');
  }
  function sample(now) {
    return [
      {name:'Maple',owner:'Jo',status:'help',heat:'Off',every:30,at:now-5*60000,note:'Asked for a phone call.'},
      {name:'Blue door',owner:'Sam',status:'unknown',heat:'Unknown',every:60,at:now-12*60000,note:'No response to the first text.'},
      {name:'Cedar',owner:'Jo',status:'ok',heat:'On',every:30,at:now-44*60000,note:'Check back at the agreed time.'},
      {name:'Hilltop',owner:'Sam',status:'ok',heat:'On',every:60,at:now-15*60000,note:''},
    ].map((p,i)=>({...p,id:i+1}));
  }
  const api={statuses,minutes,clean,validate,load,state,ordered,relative,stamp,handoff,sample};
  if(typeof module!=='undefined') module.exports=api;
  else root.Relay=api;
})(globalThis);
