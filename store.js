const PROD=[
{n:'Polo Pima Esencial',t:'tee',c:'#0a0a0a',bg:'#ffd6e0',p:59,k:'Polos'},
{n:'Vestido Lino Mar',t:'dress',c:'#ff1f5a',bg:'#ffe14d',p:179,k:'Vestidos'},
{n:'Casaca Denim Costa',t:'jacket',c:'#1f5fff',bg:'#bfe3ff',p:189,k:'Casacas'},
{n:'Jean Recto Clásico',t:'jeans',c:'#1a2f6b',bg:'#d4f5c9',p:149,k:'Pantalones'},
{n:'Hoodie Andino',t:'hoodie',c:'#00a86b',bg:'#ffcf9e',p:129,k:'Casacas'},
{n:'Falda Plisada',t:'skirt',c:'#7a2bff',bg:'#e6d4ff',p:99,k:'Faldas'},
{n:'Polo Rayas Sol',t:'tee',c:'#ff7a00',bg:'#ffb3c7',p:65,k:'Polos'},
{n:'Vestido Noche',t:'dress',c:'#e60023',bg:'#c9f0ef',p:219,k:'Vestidos'}];
/* FOTOS: pon en la carpeta img un archivo por producto, llamado 1.jpg, 2.jpg... según el orden de esta lista. Si falta una foto, se muestra el dibujo. */
const SH={tee:'M35 20L50 14Q60 26 70 14L85 20L106 44L93 56L84 47V120H36V47L27 56L14 44Z',hoodie:'M36 24L50 14Q60 28 70 14L84 24L108 102L94 106L84 68V124H36V68L26 106L12 102Z',dress:'M47 14H57Q60 26 63 14H73L77 54L98 128H22L43 54Z',jeans:'M38 14H82L88 128H66L60 56L54 128H32Z',skirt:'M40 22H80L102 112H18Z'};SH.jacket=SH.hoodie;
const DT={tee:'M50 14Q60 26 70 14',hoodie:'M44 100H76V116H44Z M54 36Q60 50 66 36',jacket:'M60 28V124 M44 80H52 M68 80H76',jeans:'M38 24H82 M60 24V56',skirt:'M40 30H80 M52 30L40 112 M68 30L80 112',dress:'M43 54H77'};
const art=(t,c)=>`<svg viewBox="0 0 120 140" role="img" aria-label="${t}"><path d="${SH[t]}" fill="${c}"/><path d="${DT[t]}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const fb=(el,i)=>{el.outerHTML=art(PROD[i].t,PROD[i].c)};const Q=s=>document.querySelector(s);let nCart=0;
function render(k){Q('#grid').innerHTML=PROD.map((p,i)=>({p,i})).filter(o=>k=='Todo'||o.p.k==k).map(({p,i})=>`<article class="card"><div class="ph" style="background:${p.bg}"><img src="img/${i+1}.jpg" alt="${p.n}" onerror="fb(this,${i})"></div><div class="cb"><h3>${p.n}</h3><span>${p.k}</span><div class="pr"><b>S/ ${p.p}</b><button class="btn" data-i="${i}">Agregar</button></div></div></article>`).join('')}
['Todo','Polos','Vestidos','Casacas','Pantalones','Faldas'].forEach((k,i)=>{const b=document.createElement('button');b.className='btn'+(i?'':' sel');b.textContent=k;b.onclick=()=>{document.querySelectorAll('#chips .btn').forEach(x=>x.classList.toggle('sel',x==b));render(k)};Q('#chips').append(b)});
Q('#pics').innerHTML=art('jacket','#0a0a0a')+art('dress','#ffe14d')+art('tee','#ffffff');
Q('#grid').onclick=e=>{if(e.target.dataset.i!==undefined){nCart++;Q('#cart').textContent='Carrito: '+nCart}};
Q('#go').onclick=()=>Q('#chips').scrollIntoView({behavior:'smooth'});
document.querySelectorAll('.nv').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nv').forEach(x=>x.classList.toggle('on',x==b));document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==b.dataset.v));if(b.dataset.v=='ml')draw()});
Q('#fab').onclick=()=>Q('#cw').classList.toggle('on');
render('Todo');
