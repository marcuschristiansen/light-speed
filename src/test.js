const fs=require('fs');const src=fs.readFileSync(__dirname+'/1-physics.js','utf8');
new Function('require',src+`
const A=(n,a,b,t)=>console.log(Math.abs(a-b)<=t?'ok  ':'FAIL',n,a);
A('gamma .99',gammaOf(.99),7.0888,.001);A('moon light s',384400/C,1.282,.002);
A('proxima earth yr',4.2465*LY/(.99*C)/YEAR,4.29,.01);A('proxima ship yr',4.2465*LY/(.99*C)/YEAR/gammaOf(.99),.605,.003);
for(const v of [.25,7.7,17,192,29979,.5*C,.9*C,.99*C,.9999*C])A('throttle inv '+v,speedAt(throttleFor(v))/v,1,1e-6);
for(const b of BODIES)console.log(b.name,fmtDist(b.along),fmtTime(b.along/C));
const run=(sim,n,f)=>{let t=0;while(t<n&&!f()){sim.step(1/60);t+=1/60}return t};
let s=new Sim();s.launch();console.log('launch',run(s,60,()=>s.mode==='fly'),s.s,s.v);
for(const x of [throttleFor(11.1),throttleFor(.99*C)]){s=new Sim();s.skipLaunch();s.xt=x;
 for(const b of BODIES.slice(1)){s.flyTo(b);const t=run(s,200,()=>s.mode==='park');console.log('to',b.name,t.toFixed(1)+'s','clock',fmtTime(s.T),'ship',fmtTime(s.tau),s.hist.length)}
 s.flyTo(BODIES[0]);console.log('home',run(s,200,()=>s.mode==='park').toFixed(1),fmtTime(s.T),fmtTime(s.gap),s.s,'consistency',s.T-s.tau-s.gap)}
s=new Sim();s.skipLaunch();s.xt=throttleFor(.99*C);let last='';const t=run(s,900,()=>s.mode==='park');console.log('cruise all',t.toFixed(0)+'s');
s=new Sim();s.skipLaunch();s.xt=throttleFor(.5*C);run(s,40,()=>s.s>1e9);const q=s.seen();A('light eq',(q.T+q.s/C)/s.T,1,1e-9);A('seen speed',q.speed,1/3,.001);A('seen/now ratio',q.s/s.s,2/3,.02);
s.xt=0;run(s,3,()=>0);s.send('hi');console.log('msg',run(s,20,()=>!s.msg).toFixed(1),s.events.pop().took,s.s/C);
console.log([.0001,1,3400,2.3e7].map(fmtWarp),fmtClock(YEAR*4.3),fmtPct(.99),fmtPct(.999999),fmtTime(3e-7));
`)(require);
