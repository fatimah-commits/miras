// مراس · محرك دائرة موحّد على شكل Graph (المرحلة 4 من خطة 6 ديسمبر).
// هذا الملف غير مستخدم في المنصة بعد: لا تحمّله أي صفحة. الغرض الآن مقارنته بالمحركين الحاليين
// (app/core/circuit.js و coach/board.js) وبمحاكٍ كهربائي مستقل (ngspice) قبل أي اقتراح استبدال.
//
// الفكرة: لا أنماط مكتوبة لكل ترتيب. اللوحة تُحوَّل إلى شبكات (Union-Find)، والقطع تصير أضلاعاً بين الشبكات:
//   مقاومة = ضلع له مقاومة، لمبة = ضلع باتجاه واحد (من الطويلة إلى القصيرة)، سلك = دمج شبكتين.
// ثم يُبحث عن كل المسارات البسيطة من المصدر إلى الأرضي، والحكم يخرج من المسارات نفسها.
// لذلك يقبل أي عدد من المقاومات واللمبات والأسلاك، لا قطعة واحدة من كل نوع.

export const PINS = ['5V','3V3','GND1','GND2'];
const ROWS_TOP = ['a','b','c','d','e'];

export function isNode(n, cols=30){
  if(typeof n!=='string') return false;
  let m;
  if((m=/^pin:(.+)$/.exec(n))) return PINS.includes(m[1]);
  if((m=/^rail:([+-]):(\d+)$/.exec(n))) return +m[2]>=1 && +m[2]<=cols;
  if((m=/^h:([a-j]):(\d+)$/.exec(n))) return +m[2]>=1 && +m[2]<=cols;
  return false;
}
// الشبكة الفيزيائية للفتحة قبل أي سلك
export function stripOf(n){
  if(n.startsWith('pin:')){ const p=n.slice(4); return p.startsWith('GND') ? 'GND' : p; }
  if(n.startsWith('rail:+')) return 'R+';
  if(n.startsWith('rail:-')) return 'R-';
  const [, r, c] = n.split(':');
  return (ROWS_TOP.includes(r) ? 'T' : 'B') + c;
}
function unionFind(){
  const p=new Map();
  const find=x=>{ if(!p.has(x)) p.set(x,x); while(p.get(x)!==x){ p.set(x,p.get(p.get(x))); x=p.get(x); } return x; };
  return { find, join(a,b){ a=find(a); b=find(b); if(a!==b) p.set(a,b); } };
}

/* state: { wires:[{a,b}], resistors:[{a,b}], leds:[{anode,cathode}] }
   (للتوافق: resistor / led المفردان مقبولان أيضاً)
   يرجع وصفاً كهربائياً: short, lit[], problems[], paths[] */
export function analyze(state, opts={}){
  const cols=opts.cols||30, ok=n=>isNode(n,cols);
  const u=unionFind();
  for(const w of state.wires||[]) if(ok(w.a) && ok(w.b)) u.join(stripOf(w.a), stripOf(w.b));
  const net=n=>ok(n) ? u.find(stripOf(n)) : null;
  const G=net('pin:GND1'), sources=[['5V',net('pin:5V')],['3V3',net('pin:3V3')]];
  const out={ short:false, lit:false, supply:null, problems:[], leds:[], paths:[] };

  // قصر: المصدر والأرضي شبكة واحدة بالأسلاك وحدها
  if(sources.some(([,S])=>S===G)){ out.short=true; out.problems.push('short'); return out; }
  if(sources[0][1]===sources[1][1]) out.problems.push('pins_bridged');

  const rs=(state.resistors||(state.resistor?[state.resistor]:[])).filter(r=>r && ok(r.a) && ok(r.b)).map(r=>[net(r.a),net(r.b)]);
  const ls=(state.leds||(state.led?[state.led]:[])).filter(l=>l && ok(l.anode) && ok(l.cathode)).map(l=>({a:net(l.anode),k:net(l.cathode)}));
  if(!rs.length) out.problems.push('resistor_missing');
  if(!ls.length){ out.problems.push('led_missing'); return out; }

  // الأضلاع بين الشبكات. قطعة طرفاها في الشبكة نفسها لا تدخل أي مسار (مقصورة).
  const edges=[];
  rs.forEach((r,i)=>{ if(r[0]===r[1]) out.problems.push('resistor_shorted'); else edges.push({t:'R',i,a:r[0],b:r[1]}); });
  ls.forEach((l,i)=>{ if(l.a===l.k) out.problems.push('led_shorted'); else edges.push({t:'L',i,a:l.a,b:l.k}); });
  if(ls.every(l=>l.a===l.k)) return out;

  // كل المسارات البسيطة من كل مصدر إلى الأرضي. اللمبة تُعبر بالاتجاهين وتُسجَّل جهة العبور:
  // fwd = من الطويلة إلى القصيرة (يمر التيار)، rev = بالعكس (لا يمر).
  const adj=new Map(); const add=(n,e,to,dir)=>{ if(!adj.has(n)) adj.set(n,[]); adj.get(n).push({e,to,dir}); };
  for(const e of edges){ add(e.a,e,e.b,'fwd'); add(e.b,e,e.a,e.t==='L'?'rev':'fwd'); }
  const paths=[];
  for(const [name,S] of sources){
    const seen=new Set([S]), used=new Set(), stack=[];
    const walk=n=>{
      if(n===G){ paths.push({supply:name, steps:stack.slice()}); return; }
      for(const x of adj.get(n)||[]){ if(used.has(x.e) || seen.has(x.to)) continue;
        used.add(x.e); seen.add(x.to); stack.push({t:x.e.t,i:x.e.i,dir:x.dir}); walk(x.to); stack.pop(); seen.delete(x.to); used.delete(x.e); }
    };
    walk(S);
  }
  out.paths=paths;
  const conducts=p=>p.steps.every(s=>s.dir==='fwd');          // لا لمبة معكوسة في المسار
  const hasR=p=>p.steps.some(s=>s.t==='R'), ledsIn=p=>p.steps.filter(s=>s.t==='L');

  // الحكم لكل لمبة من المسارات التي تمر بها
  const per=ls.map((l,i)=>{
    if(l.a===l.k) return {i,state:'shorted'};
    const mine=paths.filter(p=>p.steps.some(s=>s.t==='L'&&s.i===i));
    const live=mine.filter(conducts);
    const bare=live.find(p=>!hasR(p));                         // تيار بلا أي مقاومة في طريقه: خطر على اللمبة
    if(bare) return {i,state:'no_resistor',supply:bare.supply};
    if(live.length){ const s=live.find(p=>p.supply==='5V')||live[0]; return {i,state:'lit',supply:s.supply}; }
    // مسار كامل لولا أن هذه اللمبة وحدها مقلوبة
    const rev=mine.find(p=>p.steps.every(s=>s.dir==='fwd' || (s.t==='L'&&s.i===i)));
    if(rev) return {i,state:'reversed',supply:rev.supply};
    return {i,state:'open'};
  });
  out.leds=per;
  // ملخص بنفس مفردات المحرك الحالي (لمبة واحدة في الدرس الحالي: الأولى هي المعتبرة)
  const p0=per.find(p=>p.state!=='shorted')||per[0];
  if(p0.state==='no_resistor'){ out.problems.push('no_resistor'); out.supply=p0.supply; }
  else if(p0.state==='lit'){ out.lit=true; out.supply=p0.supply; if(p0.supply!=='5V') out.problems.push('wrong_pin'); }
  else if(p0.state==='reversed'){ out.problems.push('led_reversed'); out.supply=p0.supply; }
  else if(p0.state==='open') out.problems.push('open');
  return out;
}
