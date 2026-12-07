// المدرب المباشر (7 ديسمبر): كاميرا ثابتة فيها تشويش حسّاس طبيعي. الصورة يجب أن تُعدّ «ثابتة» ويبدأ الفحص. لوحة مرسومة، بلا صور حقيقية.
// التشغيل: python3 -m http.server 8123 (من جذر المستودع)، ثم
//   LIB=<مجلد فيه ocv/dist/opencv.js و ort/dist> NODE_PATH=$(npm root -g) node tests/coach-browser/steady.js
const {chromium}=require('playwright'); const path=require('path');
const LIB=process.env.LIB, BASE=process.env.BASE||'http://127.0.0.1:8123/';
const NOISE=+(process.env.NOISE||4);
let pass=0, fail=0; const t=(n,ok,i='')=>{ ok?pass++:fail++; console.log((ok?'✓ ':'✗ ')+n+(ok?'':'  '+i)); };
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:1024}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.route(/onnxruntime-web@1\.26\.0\/dist\/(.*)$/,r=>{const f=r.request().url().match(/dist\/([^?]*)/)[1]; r.fulfill({path:path.join(LIB,'ort/dist',f),contentType:f.endsWith('.wasm')?'application/wasm':'text/javascript',headers:{'access-control-allow-origin':'*'}})});
  await p.route(/opencv\.js/,r=>r.fulfill({path:path.join(LIB,'ocv/dist/opencv.js'),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
  await p.goto(BASE+'coach/'); await p.waitForFunction(()=>window.__coach&&__coach.S.cvReady&&window.MirasAutoCal,null,{timeout:120000});
  // لوحة تجارب مرسومة: 63 عموداً، خطا طاقة بلونين، وطاولة فيها نقوش (بلا صور حقيقية)
  await p.evaluate((NOISE)=>{
    const W=1280,H=960; window.__src=document.createElement('canvas'); __src.width=W; __src.height=H;
    const bg=document.createElement('canvas'); bg.width=W+400; bg.height=H+400; const g=bg.getContext('2d');
    let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
    g.fillStyle='#705640'; g.fillRect(0,0,bg.width,bg.height);
    for(let y=0;y<bg.height;y+=3){ g.fillStyle=`rgba(40,25,10,${0.05+0.08*rnd()})`; g.fillRect(0,y,bg.width,1+2*rnd()); }
    for(let i=0;i<160;i++){ g.fillStyle=`rgb(${30+170*rnd()|0},${30+170*rnd()|0},${30+170*rnd()|0})`; g.beginPath(); g.arc(rnd()*bg.width,rnd()*bg.height,4+10*rnd(),0,7); g.fill(); }
    const P=16, cols=63, ox=350, oy=530, X=c=>ox+c*P, Y=y=>oy+y*P;
    g.fillStyle='#eeeade'; g.fillRect(X(-1.5),Y(-4.6),(cols+2)*P,20.2*P); g.fillStyle='#cdc8bc'; g.fillRect(X(-1.5),Y(5.5)-3,(cols+2)*P,6);
    const hole=(c,y)=>{ g.fillStyle='#3c3a37'; g.fillRect(X(c)-3.2,Y(y)-3.2,6.4,6.4); };
    for(let c=0;c<cols;c++){ for(const y of [0,1,2,3,4,7,8,9,10,11]) hole(c,y); if(c%6!==5) for(const y of [-2.2,-3.2,13.2,14.2]) hole(c,y); }
    for(const [y,col] of [[-1.6,'#dc2828'],[-3.8,'#285adc'],[12.6,'#285adc'],[14.8,'#dc2828']]){ g.strokeStyle=col; g.lineWidth=2; g.beginPath(); g.moveTo(X(-0.5),Y(y)); g.lineTo(X(cols-0.5),Y(y)); g.stroke(); }
    g.fillStyle='#5a5a5a'; g.font='11px sans-serif'; for(let c=0;c<cols;c+=5) g.fillText(String(c+1),X(c)-4,Y(5.5)-14);
    g.fillStyle='#146e8c'; g.fillRect(X(18),Y(17.5),330,200); g.fillStyle='#eee'; g.font='20px sans-serif'; g.fillText('UNO',X(18)+130,Y(17.5)+100);
    window.__bg=bg; window.__geo={P,cols,ox:ox-200,oy:oy-200};
    window.__draw=(dx,dy,ang,blank)=>{ const c=__src.getContext('2d'); c.setTransform(1,0,0,1,0,0);
      if(blank){ c.fillStyle='#202020'; c.fillRect(0,0,W,H); return; }
      c.fillStyle='#705640'; c.fillRect(0,0,W,H); c.translate(W/2+dx,H/2+dy); c.rotate((ang||0)*Math.PI/180); c.translate(-W/2-200,-H/2-200); c.drawImage(bg,0,0); c.setTransform(1,0,0,1,0,0); };
    // where a board hole (c,y) lands in the image for a given motion
    window.__exp=(c,y,dx,dy,ang)=>{ let x=__geo.ox+c*__geo.P-W/2, yy=__geo.oy+y*__geo.P-H/2; const a=(ang||0)*Math.PI/180; return [x*Math.cos(a)-yy*Math.sin(a)+W/2+dx, x*Math.sin(a)+yy*Math.cos(a)+H/2+dy]; };
    __draw(0,0,0);
    // تشويش حسّاس الكاميرا: كل إطار يختلف قليلاً عن الذي قبله مع أن الكاميرا واللوحة ثابتتان
    window.__noise=NOISE; window.__shift=[0,0,0]; let s=1;
    window.__jit=0; const paint=()=>{ s=(s*1103515245+12345)&0x7fffffff; const jx=((s>>8)%2001-1000)/1000*__jit; s=(s*1103515245+12345)&0x7fffffff; const jy=((s>>8)%2001-1000)/1000*__jit; __draw(__shift[0]+jx,__shift[1]+jy,__shift[2]); if(__noise>0){ const c=__src.getContext('2d'), o=c.getImageData(0,0,W,H), d=o.data, n=__noise; for(let i=0;i<d.length;i+=4){ s=(s*1103515245+12345)&0x7fffffff; const e=((s>>8)%(2*n+1))-n; d[i]+=e; d[i+1]+=e; d[i+2]+=e; } c.putImageData(o,0,0); } requestAnimationFrame(paint); };
    paint(); __coach.useSource(__src,'image');
  },NOISE);
  await p.waitForFunction(()=>__coach.S.autoDone,null,{timeout:30000}).catch(()=>{});
  const s0=await p.evaluate(()=>({done:__coach.S.autoDone, cols:__coach.S.cols}));
  t('المعايرة التلقائية تعمل مع التشويش', s0.done && s0.cols===63, JSON.stringify(s0));
  await p.evaluate(()=>{ document.getElementById('setupDone').click(); });
  const watch=async(secs)=>{ const h={}; const t0=Date.now(); while(Date.now()-t0<secs*1000){ const v=await p.evaluate(()=>__coach.S.view); h[v]=(h[v]||0)+1; await p.waitForTimeout(100); } return h; };
  await p.waitForTimeout(1500);
  const h=await watch(12), n=Object.values(h).reduce((a,b)=>a+b,0);
  t('كاميرا ثابتة مع تشويش: الصورة «ثابتة» 95٪ من الوقت على الأقل', (h.ok||0)>=0.95*n, JSON.stringify(h));
  // اهتزاز أقل من بكسل (حامل غير صلب، تثبيت العدسة): ليس حركة
  await p.evaluate(()=>{ __jit=0.8; }); await p.waitForTimeout(1500);
  const hj=await watch(10), nj=Object.values(hj).reduce((a,b)=>a+b,0);
  t('اهتزاز أقل من بكسل: الصورة تبقى «ثابتة» 90٪ من الوقت على الأقل', (hj.ok||0)>=0.9*nj, JSON.stringify(hj));
  // اللوحة انزاحت قليلاً (ضغط على قطعة) ثم استقرت: الإرشادات ترجع فوق الفتحات وتثبت
  await p.evaluate(()=>{ __jit=0; __shift=[9,-6,0.6]; });
  await p.waitForFunction(()=>__coach.S.pin&&__coach.S.pin.on&&__coach.S.view==='ok',null,{timeout:20000}).catch(()=>{});
  const e=await p.evaluate(()=>{ const S=__coach.S, B=__coach.B; const E=f=>{ let m=0; for(const [c,y] of [[0,0],[62,0],[62,11],[0,11],[30,4]]){ const q=B.apply(S.H,c,y), x=__exp(...f(c,y),9,-6,0.6); m=Math.max(m,Math.hypot(q[0]-x[0],q[1]-x[1])); } return m/__geo.P; };
    return {pin:S.pin.on, view:S.view, err:+Math.min(E((c,y)=>[c,y]),E((c,y)=>[62-c,11-y])).toFixed(2)};
  });   // اللوحة المرسومة متماثلة: الاتجاهان مقبولان
  t('بعد انزياح اللوحة ثم استقرارها: الإرشادات ثابتة وفوق الفتحات (خطأ أقل من 0.2 فتحة)', e.pin && e.view==='ok' && e.err<0.2, JSON.stringify(e));
  const h2=await watch(6), n2=Object.values(h2).reduce((a,b)=>a+b,0);
  t('وتبقى الصورة «ثابتة» بعدها', (h2.ok||0)>=0.95*n2, JSON.stringify(h2));
  console.log(`\n${pass} نجح، ${fail} فشل`); if(errs.length) console.log('أخطاء الصفحة:',errs.slice(0,3));
  await b.close(); process.exit(fail||errs.length?1:0);
})();
