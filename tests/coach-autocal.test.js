/* مراس · الضبط التلقائي على لوحة مرسومة (بلا صور حقيقية). التشغيل: node tests/coach-autocal.test.js
   يعيد إنتاج ما ظهر على لوحة حقيقية بـ63 عموداً يوم 6 ديسمبر 2026:
   1) حروف الصفوف المطبوعة عند طرف اللوحة كانت تُحسب عموداً من الفتحات فتنزاح كل الأعمدة بمقدار عمود.
   2) صف زائد من العلامات بين نصفي اللوحة كان يمنع التعرف على الصفوف. */
const A=require('../coach/autocal.js');
let pass=0, fail=0; const t=(n,ok,i='')=>{ ok?pass++:fail++; console.log((ok?'✓ ':'✗ ')+n+(ok?'':'  '+i)); };
const ROW_Y=[0,1,2,3,4,7,8,9,10,11];
function draw(o){
  const W=1280,H=720,P=o.pitch||15.6,x0=160,y0=250,cols=o.cols||63, d=new Uint8ClampedArray(W*H*4);
  for(let i=0;i<W*H;i++){ d[i*4]=228; d[i*4+1]=226; d[i*4+2]=220; d[i*4+3]=255; }
  const rect=(cx,cy,w,h,v,rgb)=>{ for(let y=Math.round(cy-h/2);y<Math.round(cy+h/2);y++) for(let x=Math.round(cx-w/2);x<Math.round(cx+w/2);x++){ if(x<0||y<0||x>=W||y>=H) continue; const i=(y*W+x)*4; if(rgb){ d[i]=rgb[0]; d[i+1]=rgb[1]; d[i+2]=rgb[2]; } else d[i]=d[i+1]=d[i+2]=v; } };
  const X=c=>x0+c*P, Y=u=>y0+u*P;
  for(let c=0;c<cols;c++) for(const u of ROW_Y) rect(X(c),Y(u),6,6,45);
  // rails below the board (rows at 13.3 and 14.4), holes in groups of five; red line outside the far row, blue outside the near one
  for(let c=2;c<cols-2;c++){ if((c-2)%6===5) continue; rect(X(c),Y(13.3),6,6,45); rect(X(c),Y(14.4),6,6,45); }
  rect(X((cols-1)/2),Y(12.65),(cols-4)*P,6,0,[40,90,220]); rect(X((cols-1)/2),Y(15.06),(cols-4)*P,6,0,[220,40,60]);
  if(o.extraRow) for(let c=0;c<cols;c+=1) rect(X(c),Y(5.1),5,3,95);          // marks between the two halves
  const letters=(side,bold)=>{ const cx = side<0 ? X(-1.15) : X(cols-1+1.15); for(const u of ROW_Y){ if(bold) rect(cx,Y(u),9,9,60); else rect(cx,Y(u),5,6,120); } };
  if(o.left) letters(-1,o.left==='bold'); if(o.right) letters(1,o.right==='bold');
  return {d,W,H,X,Y,P,cols};
}
function run(name,o,expectOk=true){
  const B=draw(o), r=A.autoCalibrate(B.d,B.W,B.H,[0,0,B.W,B.H],{});
  if(!expectOk){ t(name+': يرفض بدل أن يخمّن', !r.ok, JSON.stringify(r).slice(0,200)); return; }
  if(!r.ok){ t(name, false, JSON.stringify(r).slice(0,200)); return; }
  // the four corner holes must be the real corner holes (within a third of a pitch), in either orientation
  const want=[[B.X(0),B.Y(0)],[B.X(B.cols-1),B.Y(0)],[B.X(B.cols-1),B.Y(11)],[B.X(0),B.Y(11)]];
  const worst=Math.max(...want.map(w=>Math.min(...r.taps.map(q=>Math.hypot(q[0]-w[0],q[1]-w[1])))));
  t(name+': الزوايا على فتحات الزوايا الحقيقية', r.cols===B.cols && worst<B.P/3, 'worst '+worst.toFixed(1)+' px, cols '+r.cols);
  t(name+': خط الموجب بجانب الخط الأحمر', !!r.rails && Math.abs(r.rails.plus)>Math.abs(r.rails.minus), JSON.stringify(r.rails));
}
run('لوحة بلا حروف', {});
run('حروف عريضة عند الطرف الأيمن فقط', {right:'bold'});
run('حروف عريضة عند الطرف الأيسر فقط', {left:'bold'});
run('حروف عند الطرفين', {left:'bold', right:'bold'});
run('حروف باهتة عند طرف واحد', {left:'faint'});
run('صف علامات زائد بين النصفين', {extraRow:true});
run('صف زائد وحروف عريضة معاً (حالة اللوحة الحقيقية)', {extraRow:true, right:'bold'});
run('لوحة 30 عموداً بحروف عند طرف', {cols:30, pitch:30, left:'bold'});
console.log(`\ncoach autocal: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
