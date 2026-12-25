{
const $=id=>document.getElementById(id), still=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- One graph: brain regions unfolding into network layers ---------- */
const cv=$('brain'),g=cv.getContext('2d');let W,H,yaw=.32,pitch=.1,seen=true,last=0,drag=null,run=!still,clock=0,mix=.5,ptr=null;
/* shared helpers */
const size=(c,x)=>{const d=Math.min(2,devicePixelRatio||1),b=c.getBoundingClientRect();c.width=b.width*d;c.height=b.height*d;x.setTransform(d,0,0,d,0,0);return[b.width,b.height]};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
/* screen x = back to front of the brain; the front unfolds first */
const nodes=GRAPH.nodes.map(([x,y,z])=>({b:[y,-z,x]})),order=nodes.map((_,i)=>i).sort((a,b)=>nodes[a].b[0]-nodes[b].b[0]);
const LAY=[14,18,18,18,18,14],layers=[];let o=0;
LAY.forEach((n,l)=>{const ids=order.slice(o,o+=n).sort((a,b)=>nodes[a].b[1]-nodes[b].b[1]);layers.push(ids);
  ids.forEach((id,i)=>{nodes[id].m=[-1.05+l*.42,(i-(n-1)/2)*.098,(l%2?.12:-.12)*(i%2?1:-1)];nodes[id].d=1-l/5})});
const wires=[];layers.slice(0,-1).forEach((A,l)=>A.forEach((a,i)=>{const B=layers[l+1];for(const k of[-3,0,2]){const j=Math.round(i/(A.length-1)*(B.length-1))+k;if(B[j]!=null)wires.push([a,B[j]])}}));
const mk=(E,brain)=>E.map(([a,b],i)=>({a,b,brain,t:(i*.618)%1,v:.00022+(i*.37%1)*.00025,on:i%(brain?4:5)===0}));
const edges=[...mk(GRAPH.edges,true),...mk(wires,false)];
/* side view of a cerebrum, front to the right */
const KEY=[[1.1,.02],[1.12,-.22],[1,-.5],[.72,-.72],[.35,-.84],[-.05,-.87],[-.45,-.8],[-.82,-.58],[-1.06,-.24],[-1.1,.1],[-.95,.32],[-.6,.42],[-.25,.46],[.05,.62],[.4,.66],[.66,.52],[.74,.32],[.95,.22]],OUT=KEY.flatMap((_,i)=>{const n=KEY.length,[a,b,c,d]=[-1,0,1,2].map(k=>KEY[(i+k+n)%n]);return[0,.2,.4,.6,.8].map(t=>b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))});
const MINT=[126,220,240],COR=[255,160,92],col=(m,a)=>`rgba(${MINT.map((v,i)=>v+(COR[i]-v)*m|0)},${a.toFixed(3)})`;
const draw=()=>{
  g.clearRect(0,0,W,H);const nar=W<=680,ox=nar?W*.5:W*.72,oy=nar?400:H*(W<1000?.29:.265),S=nar?Math.min(W*.35,140):Math.min(W*.185,H*.205,260);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const P=nodes.map(n=>{const m=ease(mix*1.7-n.d*.7),p=n.b.map((v,i)=>v+(n.m[i]-v)*m),x=p[0]*cy+p[2]*sy,b=-p[0]*sy+p[2]*cy,y=p[1]*cp-b*sp,q=p[1]*sp+b*cp,f=3.4/(3.4-q);return{x:ox+x*S*f,y:oy+y*S*f,q,m}});
  const fade=ease(1-mix*1.15);if(fade>.02){g.strokeStyle=`rgba(126,220,240,${fade*.3})`;g.fillStyle=`rgba(126,220,240,${fade*.06})`;g.lineWidth=1.6;g.beginPath();
    OUT.forEach(([x,y],i)=>{const X=ox+x*cy*S,Y=oy+y*S;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fill();g.stroke()}
  for(const e of edges){const A=P[e.a],B=P[e.b],m=(A.m+B.m)/2,al=e.brain?(1-m)**1.5*.42:m**1.5*.4;if(al<.02)continue;
    const z=.55+.45*(A.q+B.q+1)/2;g.strokeStyle=col(m,al*z);g.lineWidth=1;g.beginPath();g.moveTo(A.x,A.y);g.lineTo(B.x,B.y);g.stroke();
    if(e.on){const t=e.t,u=Math.max(0,t-.16);g.strokeStyle=col(m,Math.min(1,al*2.4));g.lineWidth=2.4;g.beginPath();g.moveTo(A.x+(B.x-A.x)*u,A.y+(B.y-A.y)*u);g.lineTo(A.x+(B.x-A.x)*t,A.y+(B.y-A.y)*t);g.stroke()}}
  P.forEach((p,i)=>{const near=ptr?Math.max(0,1-Math.hypot(ptr[0]-p.x,ptr[1]-p.y)/70):0,pulse=.5+.5*Math.sin(clock*.0016+i*2.4),r=2.6+p.q*1+pulse*1.3+near*4;
    g.fillStyle=col(p.m,.16+near*.2);g.beginPath();g.arc(p.x,p.y,r*2.5,0,7);g.fill();g.fillStyle=col(p.m,.75+.25*pulse);g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()});
};
const setRun=v=>{run=v;$('pp').textContent=v?'Pause':'Play'};
const tick=now=>{const dt=Math.min(50,now-last);last=now;
  if(seen&&!document.hidden&&!still){clock+=dt;for(const e of edges)e.t=(e.t+dt*e.v)%1;
    if(run){mix=.5+.5*Math.sin(clock*.00026)**3;$('t').value=mix*100;if(!drag)yaw=.32+.3*Math.sin(clock*.00019)}draw()}
  requestAnimationFrame(tick)};
const ro=new ResizeObserver(()=>{[W,H]=size(cv,g);draw()});ro.observe(cv);
const io=new IntersectionObserver(e=>{seen=e[0].isIntersecting});io.observe(cv);
cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,yaw,pitch];cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const b=cv.getBoundingClientRect();ptr=[e.clientX-b.left,e.clientY-b.top];if(drag){yaw=drag[2]+(e.clientX-drag[0])*.008;pitch=Math.max(-1.2,Math.min(1.2,drag[3]+(e.clientY-drag[1])*.006))}if(still)draw()});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>drag=null);cv.addEventListener('pointerleave',()=>ptr=null);
$('pp').hidden=still;$('pp').addEventListener('click',()=>setRun(!run));
$('t').addEventListener('input',e=>{setRun(false);mix=e.target.value/100;draw()});
setRun(run);requestAnimationFrame(tick);

/* ---------- Result bars ---------- */
const bars=(id,rows,max,mark)=>$(id).innerHTML=rows.map(([n,v,t,hot])=>`<div class="row${hot?' hot':''}"><span>${n}</span><div class="track"><i style="width:${v/max*100}%"></i>${mark?`<u style="left:${mark/max*100}%"></u>`:''}</div><b>${t}</b></div>`).join('');
bars('syn',[['Single call',4,'4'],['Routed and verified',5,'5',1]],5);
bars('jud',[['Plain wording',78.1,'78.1%',1],['Wrong answer, verbose',12.5,'12.5%'],['Wrong answer, confident',0,'0.0%']],100);
bars('pos',[['Before',0,'0.0%'],['After DPO',12,'12.0%'],['After SFT',16.2,'16.2%',1]],20);
bars('sen',[['Last value',.052,'0.0520'],['Physics',.0379,'0.0379'],['Neural network',.0344,'0.0344'],['Fusion of both',.0339,'0.0339',1]],.052);
const SSM=[['MMMM',.393,.330,.311],['AMMM',.404,.350,.293],['MAMM',.998,.891,.629],['MMAM',.693,.488,.359],['MMMA',.309,.301,.240],['AAAA',.400,.352,.295]];
const ssm=l=>bars('ssm',SSM.map(r=>[`<span class="stack4" role="img" aria-label="${r[0]}">${[...r[0]].map(c=>`<s class="${c}">${c}</s>`).join('')}</span>`,r[l+1]*100,(r[l+1]*100).toFixed(1)+'%',r[0]==='MAMM']),100,25);
ssm(0);const seg=[...document.querySelectorAll('.seg button')];
for(const b of seg)b.addEventListener('click',()=>{seg.forEach(x=>x.setAttribute('aria-pressed',x===b));ssm(+b.dataset.l)});

/* ---------- Lorenz: two nearby paths ---------- */
const f=([x,y,z],r)=>[10*(y-x),x*(r-z)-y,x*y-8/3*z],add=(a,b,k)=>a.map((v,i)=>v+b[i]*k);
const step=(p,r,h=.01)=>{const a=f(p,r),b=f(add(p,a,h/2),r),c=f(add(p,b,h/2),r),d=f(add(p,c,h),r);return p.map((v,i)=>v+h/6*(a[i]+2*b[i]+2*c[i]+d[i]))};
const lc=$('lor'),lg=lc.getContext('2d');let LW,LH;
const lorenz=()=>{const r=+$('rho').value;$('rn').textContent=r;
  let a=[1,1,r*.7];for(let i=0;i<4000;i++)a=step(a,r);
  let u=a,v=add(a,[1e-6,0,0],1),sum=0;for(let i=0;i<20000;i++){u=step(u,r);v=step(v,r);const w=add(v,u,-1),d=Math.hypot(...w)||1e-300;sum+=Math.log(d/1e-6);v=add(u,w,1e-6/d)}
  const lam=sum/200;
  let p=[1,1,r*.7],q=[1.02,1,r*.7];const A=[p],C=[q];for(let i=0;i<2600;i++){A.push(p=step(p,r));C.push(q=step(q,r))}
  lg.clearRect(0,0,LW,LH);const k=Math.min(LW/50,LH/56),X=p=>LW/2+p[0]*k*1.1,Y=p=>LH-14-p[2]*k*.98;
  for(const[P,c,w]of[[A,'#7edcf0',1.5],[C,'#ffa05c',1.5]]){lg.strokeStyle=c;lg.lineWidth=w;lg.globalAlpha=.75;lg.beginPath();P.forEach((p,i)=>i?lg.lineTo(X(p),Y(p)):lg.moveTo(X(p),Y(p)));lg.stroke();lg.globalAlpha=1;const e=P[P.length-1];lg.fillStyle=c;lg.beginPath();lg.arc(X(e),Y(e),7,0,7);lg.fill()}
  const t=(Math.abs(lam)<.005?0:lam).toFixed(2).replace('-','−');
  $('lam').textContent=`λ = ${t}: `+(lam>.05?'the two paths have parted':lam<-.02?'the two paths settle':'on the edge')};
let q=0;$('rho').addEventListener('input',()=>{$('rn').textContent=$('rho').value;cancelAnimationFrame(q);q=requestAnimationFrame(lorenz)});
const rl=new ResizeObserver(()=>{[LW,LH]=size(lc,lg);lorenz()});rl.observe(lc);

/* ---------- Other repositories ---------- */
$('more').innerHTML=[['llm-eval-toolkit','Adversarial tasks for statistics, hallucination, chain of thought and multi-step maths'],['selection-entropy-finance','An entropy measure from brain dynamics, tried on synthetic market regimes'],['Brain-Music-Dynamic-Modeling-DCM-VAR-Analysis','Dynamic causal modelling and vector autoregression of music listening'],['MDS','Multidimensional scaling of resting-state brain connectivity'],['co2_project','PyTorch pipeline behind the CO₂ soft sensor'],['crypto-algo-starter','A small teaching kit for backtesting trading strategies']].map(([n,d])=>`<li><a href="https://github.com/Mioulin/${n}">${n}</a>${d}</li>`).join('');

/* ---------- Views: home and two essays, routed on the hash ---------- */
const views=['brain-state','gradients'],show=()=>{const h=location.hash.slice(1),v=views.includes(h)?h:'home';
  for(const el of document.querySelectorAll('[data-view]'))el.hidden=el.dataset.view!==v;
  document.title=v==='home'?'Zalina Dezhina':document.querySelector(`[data-view="${v}"] h1`).textContent+' | Zalina Dezhina';
  if(v!=='home'||!h)scrollTo({top:0,behavior:'instant'});else document.getElementById(h)?.scrollIntoView({behavior:'instant'})};
addEventListener('hashchange',show);

/* ---------- Ball: position alone is not a state ---------- */
const bc=$('ball'),bg=bc.getContext('2d');let BW,BH,know=false,bt=0,bl=0,bseen=false;
const ball=()=>{bg.clearRect(0,0,BW,BH);const x0=BW*.4,y0=BH*.46,u=Math.min(BW/9,BH/5),G=2.2,fl=BH-26;
  const at=(vx,vy,t)=>[x0+vx*t*u,y0-(vy*t-G*t*t/2)*u],land=vy=>(vy+Math.sqrt(vy*vy+2*G*(fl-y0-13)/u))/G;
  bg.fillStyle='#3a2116';bg.fillRect(0,fl,BW,BH-fl);
  const V=know?[[1.6,2.3]]:[[-2.1,1.5],[-1.2,2.6],[-.4,.6],[.5,2.2],[1.6,2.3],[2.4,.7],[1.1,-.6]];
  V.forEach(([a,b],k)=>{const T=land(b),t=still?T:Math.min(T,(bt*.0011)%(T+1.1));bg.strokeStyle=know?'#7edcf0':'rgba(126,220,240,.55)';bg.lineWidth=know?4:2.5;bg.setLineDash(know?[]:[3,8]);bg.lineCap='round';bg.beginPath();for(let i=0;i<=50;i++){const p=at(a,b,T*i/50);i?bg.lineTo(...p):bg.moveTo(...p)}bg.stroke();bg.setLineDash([]);
    const p=at(a,b,t);bg.fillStyle=know?'#ffa05c':'rgba(255,160,92,.45)';bg.beginPath();bg.arc(...p,know?13:9,0,7);bg.fill()});
  bg.fillStyle='#ffa05c';bg.beginPath();bg.arc(x0,y0,13,0,7);bg.fill();
  if(know){const e=[x0+1.6*u*.62,y0-2.3*u*.62],an=Math.atan2(e[1]-y0,e[0]-x0);bg.strokeStyle='#f3f6f8';bg.lineWidth=3.5;bg.beginPath();bg.moveTo(x0,y0);bg.lineTo(...e);bg.stroke();bg.fillStyle='#f3f6f8';bg.beginPath();bg.moveTo(e[0]+9*Math.cos(an),e[1]+9*Math.sin(an));bg.lineTo(e[0]+9*Math.cos(an+2.4),e[1]+9*Math.sin(an+2.4));bg.lineTo(e[0]+9*Math.cos(an-2.4),e[1]+9*Math.sin(an-2.4));bg.fill()}
  bg.fillStyle='#f3f6f8';bg.font='600 17px "IBM Plex Sans",sans-serif';bg.textAlign='center';bg.fillText(know?'now, with velocity':'now',x0,y0+36);bg.textAlign='start'};
const rb=new ResizeObserver(()=>{if(bc.clientWidth){[BW,BH]=size(bc,bg);ball()}});rb.observe(bc);
const ib=new IntersectionObserver(e=>{bseen=e[0].isIntersecting});ib.observe(bc);
const kb=[...document.querySelectorAll('#know button')];
for(const b of kb)b.addEventListener('click',()=>{know=b.dataset.k==='1';kb.forEach(x=>x.setAttribute('aria-pressed',x===b));bt=0;$('knowtext').textContent=know?'Position and velocity: one future. These two numbers are the state.':'Position alone: many futures fit the same photograph.';ball()});

/* What each system must remember to take its next step */
const cells=(n,on)=>`<span class="mem">${Array.from({length:n},(_,i)=>`<i class="${on(i)}"></i>`).join('')}</span>`;
$('mem').innerHTML=[['Resting brain','mostly the present moment',i=>i===10?'on':''],['Brain at work','the present and where it was heading',i=>i===10?'on':i===9?'half':''],['State space model','a fixed-size summary, rewritten at every step',i=>i===10?'on sum':'fold'],['Transformer','everything still in the context window',i=>'on']]
  .map(([n,d,f])=>`<li><div><b>${n}</b>${d}</div>${cells(11,f)}</li>`).join('');

/* ---------- Cortex to gradient space (WebGL) ---------- */
const bin=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const gc=$('cortex'),gl=gc.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
let cseen=false,cyaw=-1.35,cpitch=.12,cdrag=null,stage=0,auto=!still,ct=0,pick=0,cdraw=()=>{};
if(!gl)gc.replaceWith(Object.assign(new Image(),{src:'assets/gradient.jpg',alt:'Cortex coloured by the principal gradient'}));
else{
  const pos=bin(CORTEX.pos,Int16Array),fac=bin(CORTEX.faces,Uint16Array),grd=bin(CORTEX.grad,Uint16Array),net=bin(CORTEX.net,Uint8Array),cur=bin(CORTEX.curv,Uint8Array),n=net.length;
  const nor=new Float32Array(n*3);for(let i=0;i<fac.length;i+=3){const[a,b,c]=[fac[i]*3,fac[i+1]*3,fac[i+2]*3],u=[0,1,2].map(k=>pos[b+k]-pos[a+k]),v=[0,1,2].map(k=>pos[c+k]-pos[a+k]),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of[a,b,c])for(let k=0;k<3;k++)nor[q+k]+=x[k]}
  for(let i=0;i<n;i++){const l=Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1;for(let k=0;k<3;k++)nor[i*3+k]/=-l}
  const vs=`attribute vec3 p,q;attribute vec2 g;attribute float w,c;uniform float C,M,Y,X,A,S,K,D,N;varying vec3 col;varying float al,keep;
  vec3 ramp(float t){vec3 a=vec3(.31,.80,.77),b=vec3(.86,.96,.90),d=vec3(.97,.70,.50),e=vec3(.94,.27,.18);return t<.35?mix(a,b,t/.35):t<.65?mix(b,d,(t-.35)/.3):mix(d,e,(t-.65)/.35);}
  vec3 rot(vec3 v,float y,float x){v=vec3(v.x*cos(y)+v.y*sin(y),v.z,-v.x*sin(y)+v.y*cos(y));return vec3(v.x,v.y*cos(x)-v.z*sin(x),v.y*sin(x)+v.z*cos(x));}
  void main(){float m=smoothstep(0.,1.,M*1.6-g.x*.6);vec3 a=rot(p,Y,X),b=vec3((g.x-.5)*1.72*A/S,(g.y-.5)*1.6/S,0.);vec3 v=mix(a,b,m);v.z+=sin(m*3.1416)*(q.x*.25);v.y+=sin(m*3.1416)*.12*q.z;
  vec3 nn=rot(q,Y,X);float li=.42+.58*max(0.,dot(nn,normalize(vec3(-.35,.6,.72))));li=mix(li*mix(1.08,.74,c),1.,m);
  float on=N<.5||abs(w-N)<.5?1.:0.;vec3 grey=vec3(.80,.86,.84),base=mix(grey,w<.5?vec3(.35,.45,.46):ramp(g.x),C);col=mix(mix(vec3(.20,.36,.39),base,.12),base,on)*li;
  keep=1.-m;al=(w<.5?0.:1.)*(on>.5?.95:.22);float z=v.z;gl_Position=vec4(v.x*S/A,v.y*S,-z*.4,1.+(1.-m)*(-z)*.16);gl_PointSize=D*(on>.5&&N>.5?3.6:2.6)*(K>.5?m:0.)*(w<.5?0.:1.);}`,
  fs=`precision highp float;varying vec3 col;varying float al,keep;uniform float K;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  void main(){if(K>.5){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(col,al);}else{if(h(gl_FragCoord.xy)>keep*1.25-.12)discard;gl_FragColor=vec4(col,1.);}}`;
  const pg=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,c);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(sh));gl.attachShader(pg,sh)}
  gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(pg));gl.useProgram(pg);
  const at=(nm,d,sz,t,no)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);const l=gl.getAttribLocation(pg,nm);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,t,no,0,0)};
  at('p',pos,3,gl.SHORT,true);at('q',nor,3,gl.FLOAT,false);at('g',grd,2,gl.UNSIGNED_SHORT,true);at('w',net,1,gl.UNSIGNED_BYTE,false);at('c',cur,1,gl.UNSIGNED_BYTE,true);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,fac,gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const U=Object.fromEntries([...'CMYXASKDN'].map(k=>[k,gl.getUniformLocation(pg,k)]));
  cdraw=()=>{const d=Math.min(2,devicePixelRatio||1),w=gc.clientWidth,h=gc.clientHeight;if(!w)return;if(gc.width!==(w*d|0)||gc.height!==(h*d|0)){gc.width=w*d;gc.height=h*d}
    gl.viewport(0,0,gc.width,gc.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const C=ease(stage),M=Math.max(0,stage-1),A=w/h;gl.uniform1f(U.C,C);gl.uniform1f(U.M,M);gl.uniform1f(U.Y,cyaw);gl.uniform1f(U.X,cpitch);gl.uniform1f(U.A,A);gl.uniform1f(U.S,Math.min(1.02,A*.92));gl.uniform1f(U.D,d*Math.max(.8,Math.min(1.25,w/800)));gl.uniform1f(U.N,pick);
    gl.uniform1f(U.K,0);gl.disable(gl.BLEND);if(M<1)gl.drawElements(gl.TRIANGLES,fac.length,gl.UNSIGNED_SHORT,0);
    if(M>0){gl.uniform1f(U.K,1);gl.enable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.POINTS,0,n);gl.enable(gl.DEPTH_TEST)}
    $('axes').style.opacity=ease((M-.6)/.4)};
  const rc=new ResizeObserver(()=>cdraw());rc.observe(gc);
  const ic=new IntersectionObserver(e=>{cseen=e[0].isIntersecting});ic.observe(gc);
  gc.addEventListener('pointerdown',e=>{cdrag=[e.clientX,e.clientY,cyaw,cpitch];gc.setPointerCapture(e.pointerId)});
  gc.addEventListener('pointermove',e=>{if(!cdrag)return;cyaw=cdrag[2]+(e.clientX-cdrag[0])*.009;cpitch=Math.max(-1.4,Math.min(1.4,cdrag[3]+(e.clientY-cdrag[1])*.007));cdraw()});
  for(const k of['pointerup','pointercancel'])gc.addEventListener(k,()=>cdrag=null);
}
const setAuto=v=>{auto=v;$('cp').textContent=v?'Pause':'Play'};$('cp').hidden=still||!gl;setAuto(auto);
$('st').addEventListener('input',e=>{setAuto(false);stage=e.target.value/100;cdraw()});$('cp').addEventListener('click',()=>{setAuto(!auto)});
$('nets').innerHTML=['Whole cortex','Vision','Movement and touch','Attention','Salience','Limbic','Control','Default mode'].map((t,i)=>`<button data-n="${i}" aria-pressed="${!i}">${t}</button>`).join('');
$('nets').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pick=+b.dataset.n;for(const x of $('nets').children)x.setAttribute('aria-pressed',x===b);cdraw()});
/* cortex 3 s, colour 2 s, hold, unfold 4 s, hold, and back */
const KF=[[0,0],[1800,0],[3800,1],[6200,1],[10200,2],[15500,2],[19000,1],[21000,0]],LEN=21000;
const kf=t=>{for(let i=1;i<KF.length;i++)if(t<=KF[i][0]){const[a,b]=[KF[i-1],KF[i]];return a[1]+(b[1]-a[1])*ease((t-a[0])/(b[0]-a[0]))}return 0};
let el=0;const loop=now=>{const dt=Math.min(50,now-el);el=now;if(!document.hidden&&!still){if(cseen){if(auto){ct=(ct+dt)%LEN;stage=kf(ct);$('st').value=stage*100}if(!cdrag&&stage<1.9)cyaw+=dt*.00022;cdraw()}if(bseen){bt+=dt;ball()}}requestAnimationFrame(loop)};requestAnimationFrame(loop);
if(still){stage=1;$('st').value=100}

/* Similarity matrix, sorted two ways: the real one behind the graph on the front page */
const fcv=bin(CORTEX.fc,Uint8Array),mx=$('mat').getContext('2d'),mat=ord=>{const im=mx.createImageData(100,100);for(let i=0;i<100;i++)for(let j=0;j<100;j++){const v=fcv[ord[i]*100+ord[j]]/255,a=v<.5?[8,26,38]:[70,165,190],b=v<.5?[70,165,190]:[255,214,180],t=v<.5?v*2:v*2-1,k=(i*100+j)*4;for(let c=0;c<3;c++)im.data[k+c]=a[c]+(b[c]-a[c])*t;im.data[k+3]=255}mx.putImageData(im,0,0)};
const plain=[...Array(100).keys()],mb=[...document.querySelectorAll('#sort button')];mat(CORTEX.order);
for(const b of mb)b.addEventListener('click',()=>{mb.forEach(x=>x.setAttribute('aria-pressed',x===b));mat(b.dataset.o==='1'?CORTEX.order:plain)});
show();
}
