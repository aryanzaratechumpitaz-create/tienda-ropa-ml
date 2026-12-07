
/* ===== CONFIGURACIÓN DE LA IA (Gemini) =====
   La API key se guarda en el archivo .env del SERVIDOR (server.js) y NUNCA llega al navegador.
   El chat llama a /api/chat y el servidor hace la petición a Gemini.
   Si abres index.html directamente (sin servidor), como respaldo puedes poner la clave aquí.
   Consíguela gratis en https://aistudio.google.com/apikey */
const AI_KEY='';                       // solo para uso sin servidor (no recomendado)
const AI_MODEL='gemini-3.5-flash-lite';     // modelo por defecto

const W=560,H=400,PAL=['#e4572e','#2e86ab','#76b041','#f2a541','#8e5ea2','#2ab7a9','#d1495b','#555'];
const $=s=>document.querySelector(s),cv=$('#cv'),ctx=cv.getContext('2d');
const MODES={
clf:{n:'Clasificador: ¿compra?',min:1,max:15,v:3,lab:v=>'k = '+v+' vecinos',
 e:'Escenario: la tienda quiere predecir si un visitante comprará. Cada punto es un cliente (minutos en la tienda y prendas vistas). Cada zona toma el color de la mayoría de sus k clientes más cercanos. Con k = 1 memoriza (sobreajuste); con k grande se vuelve muy suave.'},
reg:{n:'Regresor: ventas',min:1,max:9,v:3,lab:v=>'grado = '+v,
 e:'Escenario: predecir las ventas de cada mes para decidir cuánto stock comprar. Grado 1 es una recta (subajuste); grado 9 se retuerce para tocar cada mes (sobreajuste).'},
clu:{n:'Clustering: clientes',min:1,max:8,v:3,lab:v=>'k = '+v+' grupos',
 e:'Escenario: agrupar clientes parecidos (por gasto y frecuencia) para enviarles ofertas distintas. No usa etiquetas; los cuadrados negros son el centro de cada segmento. El error es la distancia promedio de un cliente a su centro.'},
svm:{n:'SVM: devoluciones',min:-4,max:0,v:-2,lab:v=>'λ = 10^'+v,
 e:'Escenario: anticipar qué pedidos terminarán en devolución. Busca la recta que separa las dos clases con el margen más ancho (líneas punteadas). λ grande da margen ancho y tolerante; λ pequeño exige separar casi todo.'}};
const CN={clf:['No compra','Compra'],svm:['Se queda con la prenda','Devuelve la prenda']};
const AX={clf:['Minutos en la tienda →','Prendas vistas →'],reg:['Mes del año →','Ventas →'],clu:['Gasto anual →','Compras por año →'],svm:['Precio de la prenda →','Tallas probadas →']};
/* Configuración del panel de predicción según cada modelo.
   l1/l2 = etiquetas de los 2 inputs (l2=null para regresor, que solo usa el eje X).
   xmax/ymax = rango esperado de cada entrada para mapear al canvas. def = valores por defecto. */
const PRED={
 clf:{l1:'Minutos en la tienda:',l2:'Prendas vistas:',xmax:100,ymax:20,def:[30,5]},
 svm:{l1:'Precio de la prenda (S/):',l2:'Tallas probadas:',xmax:300,ymax:15,def:[80,5]},
 reg:{l1:'Mes del año (1-12):',l2:null,xmax:12,ymax:1,def:[6,0]},
 clu:{l1:'Gasto anual (S/):',l2:'Compras por año:',xmax:5000,ymax:30,def:[1500,8]}
};
let mode='clf',cls=0,pts=[],S=7;
const rnd=()=>(S=S*16807%2147483647)/2147483647;
const nx=x=>x/W,ny=y=>1-y/H;
function solve(A,B){const n=B.length;for(let i=0;i<n;i++){let m=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];[B[i],B[m]]=[B[m],B[i]];for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];B[r]-=f*B[i]}}const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=B[i];for(let c=i+1;c<n;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}return x}
function fit(m,v,tr){
 if(!tr.length)return null;
 if(m=='clf')return{predict:(x,y)=>{const a=nx(x),b=ny(y);const d=tr.map(p=>[(nx(p.x)-a)**2+(ny(p.y)-b)**2,p.c]).sort((u,w)=>u[0]-w[0]).slice(0,v);let s=0;d.forEach(e=>s+=e[1]);return s*2>d.length?1:0}};
 if(m=='svm'){S=3;const lam=10**v;let w=[0,0],b=0;if(!tr.some(p=>p.c)||!tr.some(p=>!p.c))return null;
  for(let t=1;t<=15000;t++){const p=tr[Math.floor(rnd()*tr.length)],u=nx(p.x)-.5,q=ny(p.y)-.5,y=p.c?1:-1,lr=2/(1+t/300);
   const mg=y*(w[0]*u+w[1]*q+b);w[0]-=lr*lam*w[0];w[1]-=lr*lam*w[1];if(mg<1){w[0]+=lr*y*u;w[1]+=lr*y*q;b+=lr*y*.2}}
  return{w,b,predict:(x,y)=>w[0]*(nx(x)-.5)+w[1]*(ny(y)-.5)+b>0?1:0}}
 if(m=='reg'){const d=v+1,f=x=>{const u=2*nx(x)-1;return Array.from({length:d},(_,j)=>u**j)};
  const A=Array.from({length:d},()=>Array(d).fill(0)),B=Array(d).fill(0);
  tr.forEach(p=>{const r=f(p.x),y=ny(p.y);for(let i=0;i<d;i++){B[i]+=r[i]*y;for(let j=0;j<d;j++)A[i][j]+=r[i]*r[j]}});
  for(let i=0;i<d;i++)A[i][i]+=1e-8;const w=solve(A,B);
  return{f:x=>f(x).reduce((s,r,i)=>s+r*w[i],0)}}
 if(m=='clu'){S=5;const k=Math.min(v,tr.length),c=[];const idx=tr.map((_,i)=>i);
  for(let i=0;i<k;i++){const j=Math.floor(rnd()*idx.length);c.push([nx(tr[idx[j]].x),ny(tr[idx[j]].y)]);idx.splice(j,1)}
  const near=(x,y)=>{let b=0,bd=1e9;c.forEach((q,i)=>{const d=Math.hypot(q[0]-nx(x),q[1]-ny(y));if(d<bd){bd=d;b=i}});return[b,bd]};
  for(let it=0;it<25;it++){const s=c.map(()=>[0,0,0]);tr.forEach(p=>{const i=near(p.x,p.y)[0];s[i][0]+=nx(p.x);s[i][1]+=ny(p.y);s[i][2]++});s.forEach((e,i)=>{if(e[2])c[i]=[e[0]/e[2],e[1]/e[2]]})}
  return{c,near}}}
function err(M,m,A){if(!M||!A.length)return NaN;const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 if(m=='reg')return mean(A.map(p=>(ny(p.y)-M.f(p.x))**2));
 if(m=='clu')return mean(A.map(p=>M.near(p.x,p.y)[1]));
 return mean(A.map(p=>M.predict(p.x,p.y)!=p.c?1:0))}
const split=()=>[pts.filter(p=>p.t),pts.filter(p=>!p.t)];
function evalM(v){const[tr,te]=split(),M=fit(mode,v,tr);return{M,tr:err(M,mode,tr),te:err(M,mode,te)}}
const fmt=x=>isNaN(x)?'–':(mode=='clf'||mode=='svm')?(x*100).toFixed(1)+'%':x.toFixed(4);
function draw(){
 const M=MODES[mode],v=M.v,r=evalM(v),mod=r.M;
 ctx.clearRect(0,0,W,H);
 if(mod&&mod.predict){for(let x=0;x<W;x+=8)for(let y=0;y<H;y+=8){ctx.fillStyle=PAL[mod.predict(x+4,y+4)]+'30';ctx.fillRect(x,y,8,8)}}
 if(mode=='reg'&&mod){ctx.strokeStyle='#6b2d5c';ctx.lineWidth=3;ctx.beginPath();for(let x=0;x<=W;x+=4){const y=(1-mod.f(x))*H;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
 if(mode=='svm'&&mod){ctx.lineWidth=2;[-1,0,1].forEach(t=>{ctx.setLineDash(t?[6,5]:[]);ctx.strokeStyle='#333';ctx.beginPath();
  if(Math.abs(mod.w[1])>1e-6){for(let x=0;x<=W;x+=8){const u=nx(x)-.5,q=(t-mod.b-mod.w[0]*u)/mod.w[1],y=(1-(q+.5))*H;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}});ctx.setLineDash([])}
 pts.forEach(p=>{let col=PAL[p.c];if(mode=='reg')col='#2e86ab';if(mode=='clu'&&mod)col=PAL[mod.near(p.x,p.y)[0]];
  ctx.beginPath();ctx.arc(p.x,p.y,6,0,7);ctx.lineWidth=2.5;ctx.strokeStyle=col;ctx.fillStyle=p.t?col:'#fff';ctx.fill();ctx.stroke()});
 if(mode=='clu'&&mod)mod.c.forEach(q=>{ctx.fillStyle='#111';ctx.fillRect(q[0]*W-6,(1-q[1])*H-6,12,12)});
 ctx.fillStyle='#888';ctx.font='12px sans-serif';ctx.fillText(AX[mode][0],W/2-50,H-6);ctx.save();ctx.translate(14,H/2+30);ctx.rotate(-Math.PI/2);ctx.fillText(AX[mode][1],0,0);ctx.restore();
 $('#etr').textContent=fmt(r.tr);$('#ete').textContent=fmt(r.te);$('#egap').textContent=isNaN(r.tr+r.te)?'–':fmt(r.te-r.tr);
 verdict(r);chart();
 if($('#predout'))doPredict();
}
function verdict(r){let t;const g=r.te-r.tr;
 if(isNaN(g))t='Faltan datos. Agrega puntos o usa "Generar datos de ejemplo" (en SVM necesitas ambas clases).';
 else if(mode=='clf'||mode=='svm')t=g>.1?'Sobreajuste: va mucho mejor con lo que ya vio que con datos nuevos.':r.tr>.25?'Subajuste: ni siquiera acierta bien con sus datos de entrenamiento.':'Buen equilibrio: el error de test es parecido al de entrenamiento.';
 else if(mode=='reg')t=r.te>2*r.tr+.002?'Sobreajuste: la curva sigue el ruido del entrenamiento.':r.tr>.03?'Subajuste: la curva es muy simple para estos datos.':'Buen equilibrio: la curva generaliza bien.';
 else t='En clustering no hay respuestas correctas. Si agregas más grupos, ambos errores bajan siempre: busca el "codo" donde dejan de mejorar mucho.';
 $('#verdict').textContent=t}
function chart(){const c=$('#chart'),x=c.getContext('2d'),M=MODES[mode],CW=560,CH=270,L=50,B=36,T=14;
 x.clearRect(0,0,CW,CH);$('#ctitle').textContent='Error según el ajuste: '+M.lab(M.v).split(' =')[0].replace(/ \d.*/,'')+' ('+(mode=='clf'?'k':mode=='reg'?'grado':mode=='clu'?'k':'λ')+')';
 const vals=[];for(let v=M.min;v<=M.max;v++)vals.push(v);
 const res=vals.map(v=>evalM(v)),all=res.flatMap(r=>[r.tr,r.te]).filter(a=>!isNaN(a));
 if(!all.length){x.fillStyle='#888';x.fillText('Sin datos suficientes',L,CH/2);return}
 const mx=Math.max(...all)*1.1||1,px=i=>L+(vals.length>1?i*(CW-L-16)/(vals.length-1):0),py=e=>CH-B-(e/mx)*(CH-B-T);
 x.strokeStyle='#888';x.fillStyle='#888';x.font='12px sans-serif';x.lineWidth=1;
 x.beginPath();x.moveTo(L,T);x.lineTo(L,CH-B);x.lineTo(CW-8,CH-B);x.stroke();
 vals.forEach((v,i)=>x.fillText(v,px(i)-4,CH-B+16));x.fillText(mx.toFixed(mode=='clf'||mode=='svm'?2:3),4,T+8);x.fillText('0',30,CH-B);
 [['tr','#2e86ab'],['te','#e4572e']].forEach(([k,col])=>{x.strokeStyle=col;x.lineWidth=2.5;x.beginPath();let s=0;res.forEach((r,i)=>{if(isNaN(r[k]))return;s?x.lineTo(px(i),py(r[k])):x.moveTo(px(i),py(r[k]));s=1});x.stroke()});
 x.setLineDash([5,4]);x.strokeStyle='#888';const i=vals.indexOf(M.v);x.beginPath();x.moveTo(px(i),T);x.lineTo(px(i),CH-B);x.stroke();x.setLineDash([])}
function gen(){pts=[];const g=()=>(rnd()+rnd()+rnd()-1.5)*2,add=(x,y,c)=>pts.push({x:Math.max(10,Math.min(W-10,x)),y:Math.max(10,Math.min(H-10,y)),c,t:Math.random()<.7});
 S=Math.floor(Math.random()*1e6)+1;
 if(mode=='reg')for(let i=0;i<40;i++){const x=20+rnd()*(W-40);add(x,200-100*Math.sin(x/90)+g()*30,0)}
 else if(mode=='clu')[[130,110],[420,120],[280,310]].forEach(c=>{for(let i=0;i<30;i++)add(c[0]+g()*45,c[1]+g()*45,0)});
 else for(let i=0;i<60;i++){const c=i%2;add((c?390:170)+g()*80,200+g()*100,c)}
 draw()}
function setMode(m){mode=m;const M=MODES[m],p=$('#prm');p.min=M.min;p.max=M.max;p.value=M.v;p.step=1;$('#plab').textContent=M.lab(M.v);$('#expl').textContent=M.e;if(CN[m])document.querySelectorAll('#clsRow .btn').forEach((b,i)=>b.textContent=CN[m][i]);
 document.querySelectorAll('#models .btn').forEach(b=>b.classList.toggle('sel',b.dataset.m==m));$('#clsRow').style.display=(m=='clf'||m=='svm')?'flex':'none';
 /* Ajusta el panel de predicción al modelo actual. */
 const P=PRED[m];$('#pl1').textContent=P.l1;
 if(P.l2){$('#pl2wrap').style.display='';$('#pl2').textContent=P.l2;}else{$('#pl2wrap').style.display='none';}
 $('#pmin').value=P.def[0];$('#pprend').value=P.def[1];draw()}
Object.entries(MODES).forEach(([k,M])=>{const b=document.createElement('button');b.className='btn';b.dataset.m=k;b.textContent=M.n;b.onclick=()=>setMode(k);$('#models').append(b)});
$('#prm').oninput=e=>{MODES[mode].v=+e.target.value;$('#plab').textContent=MODES[mode].lab(MODES[mode].v);draw()};
document.querySelectorAll('#clsRow .btn').forEach(b=>b.onclick=()=>{cls=+b.dataset.c;document.querySelectorAll('#clsRow .btn').forEach(x=>x.classList.toggle('sel',x==b))});
$('#clsRow .btn').classList.add('sel');
cv.onclick=e=>{const r=cv.getBoundingClientRect();pts.push({x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,c:(mode=='clf'||mode=='svm')?cls:0,t:Math.random()<.7});draw()};
$('#gen').onclick=gen;$('#clr').onclick=()=>{pts=[];draw()};
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-selected',x==t));document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id==t.dataset.t));if(t.dataset.t=='err')draw()});
/* Chatbot */
const hist=[],KEY_STORE='modalima_gemini_key';
function say(t,c){const d=document.createElement('div');d.className='m '+c;d.textContent=t;$('#msgs').append(d);$('#msgs').scrollTop=1e9;return d}
function ctxTxt(){const r=evalM(MODES[mode].v);return 'Eres el asistente de ModaLima, tienda de ropa en línea. Catálogo: '+PROD.map(p=>p.n+' S/'+p.p).join(', ')+'. Ayudas con las prendas y explicas el Machine Learning del panel de datos con ejemplos de la tienda. Responde en español, con ejemplos simples y breves. Estado actual del laboratorio: modelo='+MODES[mode].n+', ajuste='+MODES[mode].lab(MODES[mode].v)+', puntos='+pts.length+', error de entrenamiento='+fmt(r.tr)+', error de test='+fmt(r.te)+'. Si el usuario pide una predicción, el sistema YA la calculó con el modelo real y te la dará en el mensaje: solo confírmala, explícala brevemente y usa el resultado tal cual.'}
/* Calcula la predicción con el modelo actual del canvas. Devuelve texto con el resultado. */
function predict(a,b){
 const P=PRED[mode];a=Math.max(0,Math.min(P.xmax,+a||0));if(P.l2)b=Math.max(0,Math.min(P.ymax,+b||0));
 const r=evalM(MODES[mode].v),M=r.M;
 if(!M)return 'Aún no hay datos para predecir. Pulsa "Generar datos de ejemplo" y vuelve a intentarlo.';
 const x=Math.max(10,Math.min(W-10,(a/P.xmax)*(W-20)+10));
 if(mode==='reg'){
  if(!M.f)return 'Aún no hay datos para predecir ventas. Pulsa "Generar datos de ejemplo".';
  const y=M.f(x);const ventas=Math.max(0,Math.round(y*20000));
  return 'Mes '+a+' del año. Según el Regresor (grado '+MODES.reg.v+'), ventas estimadas => S/ '+ventas+'.';
 }
 const y=Math.max(10,Math.min(H-10,H-10-(b/P.ymax)*(H-20)));
 if(mode==='clu'){
  const[g,d]=M.near(x,y);
  return 'Cliente: S/ '+a+' de gasto anual y '+b+' compras/año. Según Clustering (k='+MODES.clu.v+') => pertenece al GRUPO '+(g+1)+' (distancia a su centro: '+d.toFixed(3)+').';
 }
 const compra=M.predict(x,y);
 if(mode==='svm')return 'Prenda de S/ '+a+' con '+b+' tallas probadas. Según SVM => '+(compra?'🔄 DEVOLVERÁ LA PRENDA':'✅ SE QUEDA CON LA PRENDA')+'.';
 return 'Cliente: '+a+' min en la tienda y '+b+' prendas vistas. Según Clasificador (k='+MODES.clf.v+') => '+(compra?'✅ SÍ COMPRARÁ':'❌ NO COMPRARÁ')+'.';
}
function doPredict(){const a=+$('#pmin').value,b=+$('#pprend').value;$('#predout').textContent=predict(a,b)}
$('#predbtn').onclick=doPredict;$('#pmin').oninput=doPredict;$('#pprend').oninput=doPredict;
/* Detecta una petición de predicción en el chat y la calcula con el modelo real. */
function tryPredict(q){
 const esPred=/predic|comprar[áa]|va a compr|compraría|comprara|si compra|prediga|venta|devoluci[oó]n|grupo|segmento|clasifica/i.test(q);
 if(!esPred) return null;
 const nums=(q.match(/-?\d+(\.\d+)?/g)||[]).map(Number);
 const P=PRED[mode];let a,b;
 if(P.l2){
  if(nums.length>=2){a=nums[0];b=nums[1];}
  else if(nums.length===1){a=nums[0];b=P.def[1];}
  else {a=P.def[0];b=P.def[1];}
 } else {a=nums[0]||P.def[0];b=0;}
 return predict(a,b);
}
/* La clave está en el servidor (.env). Como respaldo sin servidor, se lee de AI_KEY o localStorage. */
const keySaved=()=>{try{return localStorage.getItem(KEY_STORE)||''}catch(e){return ''}};
const getKey=()=>((AI_KEY||'').trim()||keySaved()).trim();
const getModel=()=>AI_MODEL;
async function send(){const q=$('#q').value.trim();if(!q)return;const key=getKey();const viaServer=location.protocol.startsWith('http');
 if(!key&&!viaServer){say('Falta la API key de Gemini. Usa el servidor (npm start) con la clave en .env, o ponla en AI_KEY de app.js.','b');return}
 $('#q').value='';say(q,'u');
 /* Si pide una predicción, la calculamos con el modelo real y se la pasamos a la IA. */
 const pred=tryPredict(q);
 const prompt=pred?q+'\n\n[DATO DEL SISTEMA: '+pred+']':q;
 hist.push({role:'user',parts:[{text:prompt}]});const w=say('Pensando...','b');
 try{
  const system=ctxTxt();let t;
  if(viaServer){
   const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({system,contents:hist})});
   const d=await res.json();if(!res.ok)throw new Error(d.error||res.status);
   t=d.text;
  } else {
   const res=await fetch('https://generativelanguage.googleapis.com/v1/models/'+encodeURIComponent(getModel())+':generateContent',
    {method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({system_instruction:{parts:[{text:system}]},contents:hist})});
   const d=await res.json();if(!res.ok)throw new Error(d.error?.message||res.status);
   t=d.candidates?.[0]?.content?.parts?.map(p=>p.text).join('')||'(respuesta vacía)';
  }
  w.textContent=t;hist.push({role:'model',parts:[{text:t}]})}
 catch(e){w.textContent='No se pudo conectar: '+e.message+'. Revisa la clave, el nombre del modelo y tu conexión.';hist.pop()}}
$('#send').onclick=send;$('#q').onkeydown=e=>{if(e.key=='Enter')send()};
say('Hola, soy el asistente de ModaLima. Pregúntame por las prendas o por el panel de datos.','b');
setMode('clf');gen();
