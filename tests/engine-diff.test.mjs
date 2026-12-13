// المرحلة 4: مقارنة المحرك الموحّد (engine/netgraph.mjs) بمحرك المنصة الحالي (app/core/circuit.js) حالةً بحالة.
// لا يغيّر شيئاً في المنصة. كل اختلاف يُطبع بمثال، ولا يُعدّ أيٌّ منهما صحيحاً قبل الرجوع إلى المحاكي (ml/tools/spice_check.py).
import { analyze as oldA } from '../app/core/circuit.js';
import { analyze as newA } from '../engine/netgraph.mjs';
import fs from 'node:fs';
const B=['rail:+:5','rail:-:5','h:a:10','h:c:10','h:a:11','h:f:10'];
const opt=a=>[null,...a], pairs=[null]; for(const a of B) for(const b of B) pairs.push([a,b]);
const jump=[null,['rail:+:5','rail:-:5'],['h:a:10','h:a:11'],['rail:+:5','h:a:11']];
let n=0, same=0; const diff=new Map();
const key=r=>JSON.stringify([r.short,r.lit,r.supply,[...r.problems].sort()]);
for(const w5 of opt(B)) for(const wg of opt(B)) for(const w3 of [null,'rail:+:5','h:a:10']) for(const j of jump)
for(const r of pairs) for(const l of pairs){
  const wires=[]; if(w5) wires.push({a:'pin:5V',b:w5}); if(wg) wires.push({a:'pin:GND1',b:wg}); if(w3) wires.push({a:'pin:3V3',b:w3}); if(j) wires.push({a:j[0],b:j[1]});
  const st={wires, resistor:r&&{a:r[0],b:r[1]}, led:l&&{anode:l[0],cathode:l[1]}};
  const o=oldA(st), g=newA(st); n++;
  if(key(o)===key(g)){ same++; continue; }
  const k=key(o)+' -> '+key(g); if(!diff.has(k)) diff.set(k,{count:0,example:st}); diff.get(k).count++;
}
const rows=[...diff.entries()].sort((a,b)=>b[1].count-a[1].count).map(([k,v])=>({old_new:k,count:v.count,example:v.example}));
const res={date:'2026-12-13',states:n,agree:same,differ:n-same,kinds:rows.length,differences:rows};
if(process.env.OUT) fs.writeFileSync(process.env.OUT,JSON.stringify(res,null,1));
console.log(`engine diff: ${n} states, ${same} agree, ${n-same} differ in ${rows.length} kinds`);
for(const r of rows.slice(0,12)) console.log(' ',r.count,r.old_new,'\n     ',JSON.stringify(r.example));
// الاختبار لا يفشل بسبب الاختلافات: هي نتيجة تُدرَس. يفشل فقط إذا لم يعمل أحد المحركين.
process.exit(n>0?0:1);
