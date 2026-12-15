const assert=require('node:assert/strict'),C=require('../core.js'),S=require('../sync.js');
const base=C.seed();const clone=C.clone;function check(l,r){const out=S.merge(base,l,r);if(out.data)C.validate(out.data);return out;}
let l=clone(base),r=clone(base);l.events[0].note='本機';r.events[1].note='遠端';let v=check(l,r);assert.equal(v.data.events[0].note,'本機');assert.equal(v.data.events[1].note,'遠端');
l=clone(base);r=clone(base);l.events[0].note='L';r.events[0].duration='15';v=check(l,r);assert.equal(v.data.events[0].note,'L');assert.equal(v.data.events[0].duration,'15');
r.events[0].note='R';assert.equal(check(l,r).data,null);
l=clone(base);r=clone(base);l.expenses[0].note='L';r.expenses[0].payer='m1';assert.equal(check(l,r).data,null);
l=clone(base);r=clone(base);l.events.shift();r.events[0].note='R';assert.equal(check(l,r).data,null);
l=clone(base);r=clone(base);l.events.push({...base.events[0],id:'newL'});r.events.push({...base.events[0],id:'newR'});v=check(l,r);assert.equal(v.data.events.length,base.events.length+2);assert.deepEqual(v.data.events.slice(-2).map(x=>x.id),['newL','newR']);
l=clone(base);r=clone(base);l.events.reverse();r.events.push({...base.events[0],id:'newR'});assert.equal(check(l,r).data,null);
l=clone(base);r=clone(base);l.events.reverse();r.events[0].note='R';v=check(l,r);assert.equal(v.data.events.at(-1).note,'R');
l=clone(base);r=clone(base);l.trip.subtitle='L';r.trip.title='R';v=check(l,r);assert.equal(v.data.trip.subtitle,'L');assert.equal(v.data.trip.title,'R');
l=clone(base);r=clone(base);l.events.shift();r.expenses[0].event=base.events[0].id;v=S.merge(base,l,r);assert.ok(v.data);assert.throws(()=>C.validate(v.data)); // caller must validate cross-record refs
assert.ok(S.equal({a:1,b:2},{b:2,a:1}));assert.equal(S.equal([1,2],[2,1]),false);console.log('PASS: disjoint records/fields, same field, financial atomicity, delete/edit, additions, ordering, cross-record validation.');
