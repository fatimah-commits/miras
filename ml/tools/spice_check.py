"""Phase 4 cross-check: the circuit engines against an independent electrical simulator (ngspice).
Run:  node ml/tools/spice_states.mjs 3000 /tmp/spice_states.json && python3 ml/tools/spice_check.py /tmp/spice_states.json OUT.json
Each state becomes a netlist: 5 V and 3.3 V sources (0.05 ohm inside), wires = 1 milliohm, resistor = 220 ohm,
LED = a diode model of a red 5 mm LED. The simulator knows nothing about the engines' rules.
Classes from the simulated currents (thresholds are stated, not tuned):
  short       : more than 2 A leaves a source without passing through the LED
  bridged     : the 5 V and 3.3 V pins push more than 2 A into each other
  no_resistor : LED forward current above 30 mA (beyond a 20 mA LED's rating)
  lit         : LED forward current between 1 mA and 30 mA
  off         : below 1 mA
These numbers describe the model, not a measurement on the real parts."""
import json, re, subprocess, sys, tempfile, os
TOP='abcde'
def strip(n):
    if n.startswith('pin:'):
        p=n[4:]; return 'GND' if p.startswith('GND') else ('P'+p)
    if n.startswith('rail:+'): return 'RP'
    if n.startswith('rail:-'): return 'RM'
    _,r,c=n.split(':'); return ('T' if r in TOP else 'B')+c
def netlist(st):
    L=['miras state','V5 s5 0 5','R5 s5 P5V 0.05','V3 s3 0 3.3','R3 s3 P3V3 0.05','RG GND 0 0.001','.model LED D(IS=93.2p RS=42m N=3.73 BV=5 IBV=10u)']
    nodes={'P5V','P3V3','GND'}
    for i,w in enumerate(st.get('wires') or []):
        a,b=strip(w['a']),strip(w['b']); nodes|={a,b}
        if a!=b: L.append(f'RW{i} {a} {b} 0.001')
    r=st.get('resistor')
    if r:
        a,b=strip(r['a']),strip(r['b']); nodes|={a,b}
        if a!=b: L.append(f'RR {a} {b} 220')
    l=st.get('led'); has=False
    if l:
        a,k=strip(l['anode']),strip(l['cathode']); nodes|={a,k}
        if a!=k: L.append(f'VM {a} am 0'); L.append(f'DL am {k} LED'); has=True
    for i,n in enumerate(sorted(nodes)): L.append(f'RF{i} {n} 0 100meg')
    L+=['.op','.control','op','print i(V5) i(V3)'+(' i(VM)' if has else ''),'.endc','.end']
    return '\n'.join(L)+'\n', has
def run(st, d):
    nl,has=netlist(st); f=os.path.join(d,'c.cir'); open(f,'w').write(nl)
    o=subprocess.run(['ngspice','-b',f],capture_output=True,text=True,timeout=20).stdout
    v={m.group(1).lower():float(m.group(2)) for m in re.finditer(r'^(i\(\w+\))\s*=\s*([-+0-9.eE]+)',o,re.M)}
    if 'i(v5)' not in v: return None
    i5,i3=v['i(v5)'],v['i(v3)']; isrc=max(abs(i5),abs(i3)); il=v.get('i(vm)',0.0)
    bridged=abs(i5)>2 and abs(i3)>2 and i5*i3<0 and abs(i5+i3)<2
    c='bridged' if bridged else 'short' if isrc-max(il,0)>2 else 'no_resistor' if il>0.030 else 'lit' if il>=0.001 else 'off'
    return {'cls':c,'i_led_mA':round(il*1000,3),'i_src_A':round(isrc,4)}
def cls(e):
    return 'short' if e['short'] else 'bridged' if 'pins_bridged' in e['problems'] else 'no_resistor' if 'no_resistor' in e['problems'] else 'lit' if e['lit'] else 'off'
S=json.load(open(sys.argv[1])); res={'date':'2026-12-13','simulator':'ngspice 42','states':0,'failed_to_simulate':0,
 'old_engine':{'agree':0,'disagree':0},'new_engine':{'agree':0,'disagree':0},'old_examples':[],'new_examples':[],
 'unsafe_old':0,'unsafe_new':0,'differ_states':0,'differ_old_agree':0,'differ_new_agree':0}
with tempfile.TemporaryDirectory() as d:
    for x in S:
        r=run(x['st'],d)
        if r is None: res['failed_to_simulate']+=1; continue
        res['states']+=1
        if x.get('tag')=='engines_differ':
            res['differ_states']+=1; res['differ_old_agree']+=cls(x['old'])==r['cls']; res['differ_new_agree']+=cls(x['new'])==r['cls']
        for k in ('old','new'):
            c=cls(x[k]); ok=c==r['cls']; res[k+'_engine']['agree' if ok else 'disagree']+=1
            if not ok:
                if c in ('lit','off') and r['cls'] in ('short','no_resistor','bridged'): res['unsafe_'+k]+=1     # engine reports no danger, simulator shows one
                if len(res[k+'_examples'])<8: res[k+'_examples'].append({'engine':c,'spice':r,'state':x['st']})
json.dump(res,open(sys.argv[2],'w'),indent=1,ensure_ascii=False)
print({k:res[k] for k in res if not k.endswith('examples')})
