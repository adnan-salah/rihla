// Browser test helper, not part of the app. In the browser console on the road screen: await import('/tools/autopilot.js'); __run([106, 107]);
// It answers every exercise of those units correctly and counts wrong marks, stuck screens and sideways overflow in __stats; __done lists finished units.
const q=(s,r=document)=>[...r.querySelectorAll(s)], sleep=ms=>new Promise(r=>setTimeout(r,ms)); await sleep(1500); window.__errs=[]; addEventListener('error',e=>__errs.push(e.message)); addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)));
const {RENDER}=await import('/app/exercises.js'); const {clusters}=await import('/engine/arabic.js'); const W=await import('/engine/words.js'); const {D}=await import('/app/core.js');
for(const k of Object.keys(RENDER)){ const f=RENDER[k]; RENDER[k]=(ex,a)=>{window.__ex=ex; return f(ex,a);}; }
window.__stats={lessons:0,types:{},wrong:0,overflow:0,tappable:0,stuck:[]};
window.__play=async(unitNo)=>{ const find=()=>q('section.unit').find(s=>s.querySelector('h2').textContent.startsWith(`Unit ${unitNo}:`)); if(!find()) throw new Error(`Unit ${unitNo} is not on the road`); const n=q('ol.lessons button',find()).length;
 for(let li=0;li<n;li++){ q('ol.lessons button',find())[li].click(); await sleep(30); let guard=0;
  while(guard++<200){ const back=q('button').find(b=>b.textContent==='Back to the road'); if(back){back.click(); __stats.lessons++; await sleep(30); break;}
   const fb=q('.fb button')[0]; if(fb){ if(q('.fb.no').length) __stats.wrong++; fb.click(); await sleep(10); continue; }
   const ex=window.__ex, d=ex.data; __stats.types[ex.type]=(__stats.types[ex.type]||0)+1; if(document.documentElement.scrollWidth>innerWidth+1) __stats.overflow++; __stats.tappable+=q('.passage .word.new').length?1:0;
   const tiles=(parts)=>{ for(const p of parts){ const t=q('.tiles .btn').find(b=>!b.disabled&&b.textContent===p); if(!t){__stats.stuck.push(ex.id+' tile '+p); return;} t.click(); } q('button').find(b=>b.textContent==='Check').click(); };
   if(ex.type==='build-word') tiles(clusters(d.target)); else if(ex.type==='order') tiles(W.tokens(D.sentences.get(d.sentence).ar).map(W.bare).filter(Boolean)); else if(ex.type==='spot-letter') q('.spot button')[clusters(d.text).findIndex(c=>c[0]===d.target)].click(); else if(ex.type==='trace') q('button').find(b=>/cannot trace/.test(b.textContent)).click(); else if(ex.type==='read-aloud') q('button').find(b=>b.textContent==='I read it aloud without recording').click();
   else if(ex.type==='timed-reading'){ const count=d.passage.reduce((n,id)=>n+W.tokens(D.sentences.get(id).ar).length,0); for(let g=0;g<2;g++){ q('button').find(b=>/Start reading/.test(b.textContent)).click(); await sleep(count*60000/245+300); q('button').find(b=>b.textContent==='I have finished').click(); await sleep(30);} }
   else { const right=d.options[d.answer]; const b=q('.opts .btn').find(b=>!b.disabled&&b.textContent===right); if(!b){__stats.stuck.push(ex.id+' '+ex.type+' no option '+right); q('.opts .btn').find(b=>!b.disabled)?.click();} else b.click(); }
   await sleep(10); }
  if(guard>=200){__stats.stuck.push('lesson '+unitNo+'.'+(li+1)); q('button').find(b=>b.textContent==='Leave')?.click(); await sleep(30);} } };
window.__done=[]; window.__run=(list)=>{(async()=>{for(const n of list){try{await __play(n);}catch(e){__errs.push('play '+n+': '+e.message);} __done.push(n);}})();};
