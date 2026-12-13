// يكتب عيّنة حالات (عشوائية ببذرة ثابتة + كل أنواع الاختلاف بين المحركين) مع حكم المحركين، ليقارنها spice_check.py بالمحاكي.
import { analyze as oldA } from '../../app/core/circuit.js';
import { analyze as newA } from '../../engine/netgraph.mjs';
import fs from 'node:fs';
const B=['rail:+:5','rail:-:5','h:a:10','h:c:10','h:a:11','h:f:10','h:a:12','rail:+:20'];
let s=20261213; const rnd=n=>{ s=(s*1103515245+12345)&0x7fffffff; return (s>>8)%n; };
const pick=()=>B[rnd(B.length)], maybe=(p,f)=>rnd(100)<p?f():null;
const N=+(process.argv[2]||3000), out=[];
for(let i=0;i<N;i++){
  const wires=[]; const w=(a)=>{ const b=pick(); wires.push({a,b}); };
  if(rnd(100)<85) w('pin:5V'); if(rnd(100)<85) w('pin:GND1'); if(rnd(100)<25) w('pin:3V3'); if(rnd(100)<25) wires.push({a:pick(),b:pick()});
  const st={wires, resistor:maybe(92,()=>({a:pick(),b:pick()})), led:maybe(95,()=>({anode:pick(),cathode:pick()}))};
  const o=oldA(st), g=newA(st);
  out.push({st, old:{short:o.short,lit:o.lit,problems:o.problems}, new:{short:g.short,lit:g.lit,problems:g.problems}});
}
// كل الحالات التي يختلف فيها المحركان في الحكم نفسه (لا في ترتيب الملاحظات) من فضاء tests/engine-diff.test.mjs
const B2=['rail:+:5','rail:-:5','h:a:10','h:c:10','h:a:11','h:f:10'], pairs=[null]; for(const a of B2) for(const b of B2) pairs.push([a,b]);
const cls=r=>r.short?'short':r.problems.includes('no_resistor')?'no_resistor':r.lit?'lit':'off';
let nd=0;
for(const w5 of [null,...B2]) for(const wg of [null,...B2]) for(const w3 of [null,'rail:+:5','h:a:10']) for(const j of [null,['rail:+:5','rail:-:5'],['h:a:10','h:a:11'],['rail:+:5','h:a:11']])
for(const r of pairs) for(const l of pairs){
  const wires=[]; if(w5) wires.push({a:'pin:5V',b:w5}); if(wg) wires.push({a:'pin:GND1',b:wg}); if(w3) wires.push({a:'pin:3V3',b:w3}); if(j) wires.push({a:j[0],b:j[1]});
  const st={wires, resistor:r&&{a:r[0],b:r[1]}, led:l&&{anode:l[0],cathode:l[1]}}, o=oldA(st), g=newA(st);
  if(cls(o)!==cls(g)){ nd++; out.push({st, tag:'engines_differ', old:{short:o.short,lit:o.lit,problems:o.problems}, new:{short:g.short,lit:g.lit,problems:g.problems}}); }
}
console.log(nd,'states where the two engines give a different verdict');
fs.writeFileSync(process.argv[3]||'/tmp/spice_states.json',JSON.stringify(out)); console.log(out.length,'states');
