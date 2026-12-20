const {test} = require('node:test');
const assert=require('node:assert/strict');
const R=require('./docs/core.js');
const now=1797770000000;
const people=R.sample(now);

test('requests surface first, then unanswered checks, overdue checks and recent replies',()=>{
  assert.deepEqual(R.ordered(people,now).map(p=>p.reason),['Help requested','No reply yet','Check-in due','Checked in']);
  assert.equal(R.ordered(people,now).filter(p=>p.waiting).length,3);
});
test('a recent reply never hides loss of heat',()=>{
  const off={...people[3],heat:'Off'};
  assert.equal(R.state(off,now).urgent,true);
  assert.equal(R.state(off,now).reason,'Heat off');
  assert.equal(R.state({...off,status:'help'},now).reason,'Help requested');
});
test('a reply becomes stale at its exact deadline, even after midnight',()=>{
  const t=Date.UTC(2026,11,19,23,55);
  const p={...people[3],every:15,at:t};
  assert.equal(R.state(p,t+899999).waiting,false);
  assert.equal(R.state(p,t+900000).waiting,true);
  assert.equal(R.state(p,t-1).reason,'Check device clock');
  assert.equal(R.state(people[0],t-1).reason,'Help requested');
});
test('load rejects damaged, unrecognized and ambiguous storage',()=>{
  const good=JSON.stringify({version:1,people});
  assert.deepEqual(R.load(good),people);
  for(const raw of ['?', '{}', JSON.stringify({version:1,people:[people[0],people[0]]})])
    assert.throws(()=>R.load(raw));
  for(const bad of [{id:0},{every:0},{at:Infinity},{name:'   '},{heat:'ok'},{status:'constructor'}])
    assert.throws(()=>R.validate({...people[0],...bad}));
});
test('handoff omits private notes by default and never claims delivery',()=>{
  const normal=R.handoff(people,now);
  assert.ok(!normal.includes(people[0].note));
  assert.ok(normal.includes('No calls or messages have been sent'));
  assert.ok(R.handoff(people,now,true).includes(people[0].note));
  assert.ok(normal.indexOf('Maple')<normal.indexOf('Hilltop'));
  assert.equal(R.clean('a\n b\u202e'),'a b');
});
