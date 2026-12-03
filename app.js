/* Warehouse Optimization Simulator - plain JavaScript, no build step. Open index.html. */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const fmt=x=>Number.isInteger(x)?x:+x.toFixed(2);
const big=x=>x<1e6?Math.round(x).toLocaleString():x.toExponential(2);
const NAV=[['overview','Overview','◧'],['input','Warehouse Input','▤'],['dp','Dynamic Programming','▦'],['brute','Brute Force','☰'],['bt','Backtracking','⑂'],['cmp','Algorithm Comparison','▥'],['cx','Complexity Analysis','∑'],['learn','Learning Center','✎'],['hist','Execution History','⟲']];
const COL={dp:'#8b5cf6',bf:'#fbbf24',bt:'#34d399'},LAB={dp:'Dynamic Programming',bf:'Brute Force',bt:'Backtracking'};
let hist=[];try{hist=JSON.parse(localStorage.getItem('wh_hist'))||[]}catch(e){}
const S={page:'overview',data:{name:'Central Warehouse',W:5,unit:'kg',items:SAMPLE.map(x=>({...x}))},runs:null,st:{},cache:{},cx:{n:10,W:50}};
const st=p=>S.st[p]||(S.st[p]={k:0,play:false,sp:6,len:1});
const stopAll=()=>Object.values(S.st).forEach(s=>{s.play=false;clearInterval(s.t)});
const cache=(k,f)=>S.cache[k]||(S.cache[k]=f());
function setData(d){stopAll();S.data=d;S.runs=null;S.st={};S.cache={};}
function play(p){const s=st(p);clearInterval(s.t);s.play=true;if(s.k>=s.len-1)s.k=0;
  s.t=setInterval(()=>{if(s.k>=s.len-1){s.play=false;clearInterval(s.t);}else s.k++;draw();},1100-s.sp*100);}

const warn=t=>`<div class="warn">${t}</div>`;
const card=(t,b,c='')=>`<section class="card ${c}">${t?`<h3>${t}</h3>`:''}${b}</section>`;
const stat=(l,v,t='')=>`<div class="stat ${t}"><span>${l}</span><b>${v}</b></div>`;
const bars=(title,rows,f=big,note='')=>{const m=Math.max(...rows.map(r=>r.val),1e-9);
  return card(title,rows.map(r=>`<div class="bar-row"><span>${r.label}</span><div class="track"><i style="width:${Math.max(2,r.val/m*100)}%;background:${r.color}"></i></div><b class="mono">${f(r.val)}</b></div>`).join('')+(note?`<p class="muted small">${note}</p>`:''));};
function controls(p,unit){const s=st(p);
  return `<div class="controls"><button class="btn" data-act="play" data-p="${p}">${s.play?'❚❚ Pause':'▶ Play'}</button>
  <button class="btn ghost" data-act="prev" data-p="${p}">◀ Prev</button><button class="btn ghost" data-act="next" data-p="${p}">Next ▶</button>
  <button class="btn ghost" data-act="reset" data-p="${p}">↺ Reset</button>
  <label class="speed">Speed<input type="range" min="1" max="10" value="${s.sp}" data-speed="${p}"></label>
  <span class="muted mono">${unit} ${s.k+1} / ${s.len}</span></div>`;}
function result(r,items,W,extra=''){const w=r.picked.reduce((a,i)=>a+items[i].w,0);
  return card('Final result',`<div class="stats">${stat('Selected products',esc(names(items,r.picked)))}${stat('Total value',r.value,'gold')}${stat('Total weight',w+' '+S.data.unit)}${stat('Remaining capacity',(W-w)+' '+S.data.unit)}${stat('Utilization',(w/W*100).toFixed(0)+'%')}${extra}</div>`,'gold-edge');}
const errsHtml=()=>{const e=validate(S.data);return e.map(x=>warn(esc(x))).join('')||'<p class="ok">Input is valid. All algorithms receive exactly this data. Weights and capacity are whole numbers because the DP table needs integer columns.</p>';};

/* ---------- pages ---------- */
function pOverview(){const d=S.data,t=d.items.reduce((a,x)=>a+(Number(x.v)||0),0),ok=!validate(d).length;
  return `<div class="stats">${stat('Warehouse capacity',esc(d.W)+' '+d.unit)}${stat('Products',d.items.length)}${stat('Total available value',t)}${stat('Algorithms','3 implemented')}${stat('Last result',S.runs?S.runs.R.bf.value+' (max value)':'Not run yet','gold')}</div>`+
  card('Best algorithm recommendation',`<p>${S.runs?S.runs.rec:'Run all three algorithms on the Comparison page to get a recommendation based on measured results.'}</p><button class="btn" data-act="nav" data-page="${ok?'cmp':'input'}">${ok?'Open comparison':'Fix input'}</button>`,'gold-edge')+
  card('What this simulator teaches','<p>Enter warehouse data once. Step through the DP table, every Brute Force combination and the Backtracking decision tree, then compare real measured runs.</p>');}

function pInput(){const d=S.data;
  const rows=d.items.map((x,i)=>`<tr><td><input data-i="${i}" data-f="name" aria-label="Name" value="${esc(x.name)}"></td><td><input data-i="${i}" data-f="w" type="number" aria-label="Weight" value="${esc(x.w)}"></td><td><input data-i="${i}" data-f="v" type="number" aria-label="Value" value="${esc(x.v)}"></td><td><button class="icon" data-act="del" data-i="${i}" aria-label="Delete">🗑</button></td></tr>`).join('');
  return card('Warehouse',`<div class="form"><label>Name<input data-w="name" value="${esc(d.name)}"></label><label>Capacity (W)<input data-w="W" type="number" value="${esc(d.W)}"></label>
    <label>Unit<select data-w="unit">${['kg','m³','pallet slots'].map(u=>`<option${u===d.unit?' selected':''}>${u}</option>`).join('')}</select></label></div>`)+
  card('Products',`<div class="scroll"><table><thead><tr><th>Product</th><th>Weight</th><th>Value</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="controls"><button class="btn" data-act="add">+ Add product</button><button class="btn ghost" data-act="sample" data-n="4">Small sample</button><button class="btn ghost" data-act="sample" data-n="8">Medium sample</button><button class="btn ghost" data-act="sample" data-n="16">Large sample</button>
    <button class="btn ghost" data-act="random">Random</button><button class="btn ghost" data-act="csv">Export CSV</button><button class="btn ghost" data-act="clear">Clear all</button></div><div id="errs">${errsHtml()}</div>`);}

function pDP(){if(validate(S.data).length)return warn('Fix the input errors first.');
  const {W,items}=prep(S.data),n=items.length;
  if(n*(W+1)>3000)return warn(`This table would have ${n*(W+1)} cells. The visualizer is limited to 3000 cells. Use the Comparison page for large inputs.`);
  const r=cache('dp',()=>dp(items,W,true)),s=st('dp');s.len=r.steps.length;s.k=Math.min(s.k,s.len-1);
  const g=Array.from({length:n+1},()=>Array(W+1).fill(null));g[0].fill(0);const path=new Set();
  for(let j=0;j<=s.k;j++){const q=r.steps[j];if(q.kind==='cell')g[q.i][q.c]=q.val;else path.add(q.i+','+q.c);}
  const t=r.steps[s.k],it=items[t.i-1],dep=t.kind==='cell'?[[t.i-1,t.c,'exc'],...(it.w<=t.c?[[t.i-1,t.c-it.w,'inc']]:[])]:[];
  const cls=(i,c)=>{let x='';if(t.i===i&&t.c===c)x+=' cur';const d=dep.find(d=>d[0]===i&&d[1]===c);if(d)x+=' '+d[2];if(path.has(i+','+c))x+=' path';if(s.k===s.len-1&&i===n&&c===W)x+=' final';return x;};
  const table=`<div class="scroll"><table class="dp"><thead><tr><th></th>${Array.from({length:W+1},(_,c)=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${g.map((row,i)=>`<tr><th>${i?esc(items[i-1].name):'∅'}</th>${row.map((v,c)=>`<td class="${cls(i,c)}">${v===null?'·':v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const nm=it?esc(it.name):'';
  const persp=t.kind==='cell'?`<p class="big-q">Considering Product <b>${nm}</b> at capacity <b>${t.c}</b>.</p><ul class="explain">
    <li><b>Exclude:</b> keep the best value without ${nm}, which is dp[${t.i-1}][${t.c}] = <b>${t.skip}</b>.</li>
    <li><b>Include:</b> ${t.take===null?`${nm} weighs ${it.w}, more than capacity ${t.c}, so it cannot be included.`:`remaining capacity is ${t.c}−${it.w} = ${t.c-it.w}; best there is ${t.take-it.v}; add value ${it.v} → <b>${t.take}</b>.`}</li>
    <li><b>Decision:</b> ${t.choice==='include'?`Include wins (${t.take} > ${t.skip}).`:t.take===null?'Exclude, because the item does not fit.':`Exclude wins or ties (${t.skip} ≥ ${t.take}).`} The cell becomes <b>${t.val}</b>.</li></ul>`
   :`<p class="big-q">Tracing back from the answer: row <b>${nm}</b>, capacity <b>${t.c}</b>.</p><p>${t.inc?`The value differs from the row above, so ${nm} was included. Capacity drops by ${it.w}.`:`The value equals the row above, so ${nm} was not needed.`}</p>`;
  return card('DP table',`<div class="legend"><i class="cur"></i>Current<i class="inc"></i>Include source<i class="exc"></i>Exclude source<i class="path"></i>Solution path<i class="final"></i>Answer</div>${table}${controls('dp','cell')}`)+
   card('Perspective: why this decision?',persp,'persp')+result(r,items,W,stat('DP states calculated',r.states))+
   card('Complexity',`<p><b>Time O(n × W)</b> and <b>Space O(n × W)</b>. The table stores every sub-answer so each is computed once and reused, trading memory for speed. Estimated memory: ${r.mem} bytes.</p>`);}

function pBrute(){if(validate(S.data).length)return warn('Fix the input errors first.');
  const {W,items}=prep(S.data),n=items.length;
  if(n>12)return warn(`${n} products means ${big(2**n)} combinations. The visualizer is limited to 12 products. The Comparison page can time larger runs after a confirmation.`);
  const r=cache('bf',()=>brute(items,W,true)),s=st('bf');s.len=r.steps.length;s.k=Math.min(s.k,s.len-1);
  const t=r.steps[s.k],set=m=>esc(names(items,[...Array(n).keys()].filter(i=>(m>>i)&1))),end=s.k===s.len-1;
  const status=x=>end&&x.m===r.bestMask?'Optimal':!x.ok?'Exceeds Capacity':x.nb?'Current Best':'Valid';
  const rows=r.steps.slice(Math.max(0,s.k-60),s.k+1).map(x=>`<tr class="${x.m===t.m?'hl':''}"><td>${x.m+1}</td><td>${set(x.m)}</td><td>${x.w}</td><td>${x.v}</td><td><span class="tag ${status(x).replace(' ','')}">${status(x)}</span></td></tr>`).join('');
  return card('All combinations (2ⁿ)',`<div class="scroll tall"><table><thead><tr><th>#</th><th>Products</th><th>Weight</th><th>Value</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div><p class="muted small">Showing the latest 61 combinations examined.</p>${controls('bf','combination')}`)+
  card('Perspective: current combination',`<ol class="explain"><li>Included products: <b>${set(t.m)}</b></li><li>Total weight: <b>${t.w}</b></li><li>Total value: <b>${t.v}</b></li><li>${t.ok?`Fits, since ${t.w} ≤ ${W}.`:`Exceeds capacity, since ${t.w} > ${W}.`}</li>
    <li>${t.nb?'<b>Better than the previous best, so it becomes the new best.</b>':t.ok?`Valid, but not better than the best so far (${t.best}).`:'Ignored because it is invalid.'}</li></ol>`,'persp')+
  result(r,items,W,stat('Combinations generated',r.total)+stat('Valid',r.valid)+stat('Invalid',r.total-r.valid))+
  card('Complexity',`<p><b>Time O(n × 2ⁿ)</b>, auxiliary space O(n). Every product doubles the number of subsets: n=10 gives 1,024, n=20 gives ${big(2**20)}, n=30 gives ${big(2**30)}. That is exponential growth.</p>`);}

function pBT(){if(validate(S.data).length)return warn('Fix the input errors first.');
  const {W,items}=prep(S.data),n=items.length;
  if(n>10)return warn('The decision tree view is limited to 10 products. Use the Comparison page to time larger inputs.');
  const r=cache('bt',()=>backtrack(items,W,true)),s=st('bt');s.len=r.steps.length;s.k=Math.min(s.k,s.len-1);
  const m=new Map();let max=-1;for(let j=0;j<=s.k;j++){const x=r.steps[j];m.set(x.id,x.status);max=Math.max(max,x.id);}
  const t=r.steps[s.k],nd=r.nodes[t.id];
  const cl=id=>id===t.id?'cur':id===t.bestId?'best':m.get(id)==='pruned'?'pruned':m.get(id)==='valid'||m.get(id)==='leaf'?'valid':'';
  const tree=r.nodes.slice(0,max+1).map(x=>`<div id="n${x.id}" class="node ${cl(x.id)}" style="margin-left:${x.depth*22}px"><b>${esc(x.label)}</b><span class="mono">${esc(names(items,x.set))} · w=${x.w} · v=${x.v}</span></div>`).join('');
  return card('Live decision tree',`<div class="legend"><i class="cur"></i>Current<i class="valid"></i>Promising<i class="pruned"></i>Pruned<i class="best"></i>Best</div><div class="tree">${tree}</div>${controls('bt','step')}`)+
  card('Perspective: this recursive call',`<ul class="explain"><li>Product index: <b>${nd.i}</b> of ${n}</li><li>Selected: <b>${esc(names(items,nd.set))}</b></li><li>Weight <b>${nd.w}</b>, value <b>${nd.v}</b>, remaining capacity <b>${W-nd.w}</b></li><li>Decision: <b>${esc(nd.label)}</b></li></ul><p class="${t.status==='pruned'?'bad':'ok'}">${t.msg}</p>`,'persp')+
  result(r,items,W,stat('Recursive calls',r.calls)+stat('Explored',r.explored)+stat('Pruned',r.pruned,'red'))+
  card('Complexity',`<p><b>Worst-case time O(2ⁿ)</b>, auxiliary space O(n) (recursion depth). Pruning cuts branches the moment weight exceeds W, so far fewer than 2ⁿ calls may run. The worst case stays O(2ⁿ) because with generous capacity nothing is pruned. Here: ${r.calls} calls of a possible ${2**(n+1)-1}.</p>`);}

function recommend(R,n,W){const ks=Object.keys(R).filter(k=>R[k]);if(!ks.length)return '';
  const f=ks.reduce((a,b)=>R[a].ms<=R[b].ms?a:b);
  const why={dp:`Its work grows with n × W = ${n*(W+1)}, which stays modest for integer capacities.`,bf:`With only ${n} products there are just ${big(2**n)} subsets, and it is the simplest way to verify the others.`,bt:'Capacity limits cut many branches, so it examined fewer states than the 2ⁿ worst case.'}[f];
  return `${LAB[f]} was fastest on this dataset (${R[f].ms.toFixed(3)} ms measured). ${why} Theory alone does not decide: for small n the constant factors matter, and for large n or large W the picture changes. DP remains the general choice for moderate integer capacities, Brute Force for small verification runs, Backtracking when capacity prunes many branches.`;}
function runAll(){
  const {W,items}=prep(S.data),n=items.length;
  if(n>24){alert('Brute Force and Backtracking are capped at 24 products here.');return;}
  if(n>16&&!confirm(`Brute Force will check ${big(2**n)} combinations and may freeze the page for a while. Continue?`))return;
  const reps=n>14?1:5,R={};
  R.dp=n*(W+1)<=5e6?timeIt(()=>dp(items,W),reps):null;R.bf=timeIt(()=>brute(items,W),reps);R.bt=timeIt(()=>backtrack(items,W),reps);
  const vis=n<=10&&n*(W+1)<=3000?{dp:dp(items,W,true),bf:brute(items,W,true),bt:backtrack(items,W,true)}:null;
  const rec=recommend(R,n,W);S.runs={R,vis,rec,n,W};S.st.cmp=undefined;
  hist=[{t:new Date().toLocaleString(),name:S.data.name,n,W,value:R.bf.value,rec:rec.split(' was')[0]},...hist].slice(0,30);
  try{localStorage.setItem('wh_hist',JSON.stringify(hist))}catch(e){}
}
function pCmp(){if(validate(S.data).length)return warn('Fix the input errors first.');
  let out=card('',`<div class="controls" style="margin:0"><button class="btn" data-act="run">▶ Run all three</button><span class="muted">Same dataset, same timing method (best of several runs using performance.now).</span></div>`);
  if(!S.runs)return out;
  const {R,vis,rec,n,W}=S.runs,{items}=prep(S.data),ks=Object.keys(R).filter(k=>R[k]),opt=Math.max(...ks.map(k=>R[k].value));
  const row=(l,f)=>`<tr><td>${l}</td>${['dp','bf','bt'].map(k=>`<td>${R[k]?f(R[k]):'Skipped'}</td>`).join('')}</tr>`;
  out+=card('Performance dashboard',`<div class="scroll"><table><thead><tr><th>Metric</th><th>DP</th><th>Brute Force</th><th>Backtracking</th></tr></thead><tbody>
   ${row('Maximum value',r=>r.value)}${row('Selected products',r=>esc(names(items,r.picked)))}${row('Total weight',r=>r.picked.reduce((a,i)=>a+items[i].w,0))}${row('Execution time',r=>r.ms.toFixed(3)+' ms')}${row('Operations',r=>big(r.ops))}${row('Memory (estimated)',r=>big(r.mem)+' B')}${row('Optimal solution',r=>r.value===opt?'Yes':'No')}</tbody></table></div>
   <p class="muted small">Timer resolution is limited (often 0.005–0.1 ms), so very small times are noisy. Operations are counted in the code. Memory is an estimate from the data structures, not a profiler reading.</p>`);
  out+=card('Recommendation',`<p>${rec}</p>`,'gold-edge');
  const mw=Math.max(...items.map(i=>i.w)),mv=Math.max(...items.map(i=>i.v),1);
  const sc=items.map((x,i)=>{const cx=20+x.w/mw*180,cy=120-x.v/mv*100;return `<circle cx="${cx}" cy="${cy}" r="6" fill="${R.bf.picked.includes(i)?'#fbbf24':'#8b5cf6'}"/><text x="${cx+9}" y="${cy+4}">${esc(x.name)}</text>`;}).join('');
  out+=`<div class="grid3">${bars('Execution time (ms)',ks.map(k=>({label:LAB[k],val:R[k].ms,color:COL[k]})),v=>v.toFixed(3))}${bars('Operation count',ks.map(k=>({label:LAB[k],val:R[k].ops,color:COL[k]})))}${bars('Memory (bytes)',ks.map(k=>({label:LAB[k],val:R[k].mem,color:COL[k]})))}
   ${bars('Theoretical time complexity',[{label:'DP n×W',val:n*(W+1),color:COL.dp},{label:'Brute n×2ⁿ',val:n*2**n,color:COL.bf},{label:'Backtracking 2ⁿ',val:2**n,color:COL.bt}],big,'Theory, not measured.')}
   ${bars('Capacity utilization (%)',ks.map(k=>({label:LAB[k],val:R[k].picked.reduce((a,i)=>a+items[i].w,0)/W*100,color:COL[k]})),v=>v.toFixed(0)+'%')}
   ${card('Weight versus value',`<svg viewBox="0 0 220 140" class="scatter">${sc}</svg><p class="muted small">x = weight, y = value. Gold = chosen.</p>`)}</div>`;
  if(!vis)return out+warn('Side-by-side stepping is available for up to 10 products and 3000 DP cells.');
  const s=st('cmp');s.len=101;const p=s.k/100;
  const panel=k=>{const v=vis[k],i=Math.min(v.steps.length-1,Math.floor(p*v.steps.length)),x=v.steps[i];let d,sel='',w,val;
    if(k==='dp'){d=x.kind==='cell'?`${esc(items[x.i-1].name)} at capacity ${x.c}: ${x.choice}`:`Tracing back at ${esc(items[x.i-1].name)}`;val=x.val;w=x.c;sel=i===v.steps.length-1?names(items,v.picked):'';}
    if(k==='bf'){const idx=[...Array(n).keys()].filter(j=>(x.m>>j)&1);d=x.ok?(x.nb?'Valid, new best':'Valid'):'Exceeds capacity';sel=names(items,idx);w=x.w;val=x.v;}
    if(k==='bt'){const nd=v.nodes[x.id];d=x.msg;sel=names(items,nd.set);w=nd.w;val=nd.v;}
    return card(LAB[k],`<div class="mini" style="--c:${COL[k]}"><i style="width:${(i+1)/v.steps.length*100}%"></i></div><ul class="explain"><li>Step <b>${i+1}</b> of ${v.steps.length}</li><li>${d}</li><li>Selected: ${esc(sel||'None')}</li><li>Weight/column: ${w} · Value: ${val}</li><li>Time ${R[k].ms.toFixed(3)} ms · ${big(R[k].ops)} ops · ${big(R[k].mem)} B</li></ul>`);};
  return out+`<h2 class="sub-h">Synchronized execution</h2>${card('',controls('cmp','progress'))}<div class="grid3">${['dp','bf','bt'].map(panel).join('')}</div>`;}

function cxOut(){const {n,W}=S.cx;return `<div class="stats">${stat('DP  n × W',big(n*W))}${stat('Brute Force  n × 2ⁿ',big(n*2**n))}${stat('Backtracking  2ⁿ (worst)',big(2**n))}</div>`;}
function pCx(){const Q=[['What is Big-O?','An upper bound on how the work grows with input size, ignoring constants.'],['What is n?','The number of products.'],['What is W?','The warehouse capacity as a number. DP needs a column for each unit.'],['Exponential growth','Adding one product doubles the subsets (2ⁿ), so the work explodes quickly.'],['Pseudo-polynomial','O(nW) is polynomial in the value of W, but exponential in the number of bits needed to write W.'],['Why does DP use a table?','Sub-problems repeat. Storing each answer once avoids recomputing it.'],['Why recursion or combinations?','Brute Force and Backtracking have no stored answers, so they explore choices directly.'],['Why can pruning help?','Cutting a branch skips every subset below it, but the worst case with no pruning is still 2ⁿ.']];
  return card('Complexity calculator (theoretical)',`<div class="form"><label>n products<input type="number" min="1" max="200" value="${S.cx.n}" data-cx="n"></label><label>Capacity W<input type="number" min="1" value="${S.cx.W}" data-cx="W"></label></div><div id="cxout" style="margin-top:14px">${cxOut()}</div><p class="muted small">These are growth formulas. Measured runtime on the Comparison page depends on the machine and on pruning.</p>`)+
  card('Summary','<table><thead><tr><th>Algorithm</th><th>Time</th><th>Auxiliary space</th></tr></thead><tbody><tr><td>Dynamic Programming</td><td>O(nW)</td><td>O(nW)</td></tr><tr><td>Brute Force</td><td>O(n × 2ⁿ)</td><td>O(n)</td></tr><tr><td>Backtracking</td><td>O(2ⁿ) worst case</td><td>O(n)</td></tr></tbody></table>')+
  `<div class="grid3">${Q.map(q=>card(q[0],`<p>${q[1]}</p>`)).join('')}</div>`;}
const PSEUDO={'Dynamic Programming':`for i = 1..n:\n  for c = 0..W:\n    dp[i][c] = dp[i-1][c]            // exclude\n    if w[i] <= c:\n      dp[i][c] = max(dp[i][c], dp[i-1][c-w[i]] + v[i])  // include\nanswer = dp[n][W]; trace back to find items`,'Brute Force':`best = 0\nfor each subset S of items:\n  if weight(S) <= W and value(S) > best:\n    best = value(S)\nreturn best`,'Backtracking':`go(i, weight, value):\n  if weight > W: return          // prune\n  if i == n: best = max(best, value); return\n  select item i;  go(i+1, weight+w[i], value+v[i])\n  undo item i;    go(i+1, weight, value)`};
const pLearn=()=>Object.keys(PSEUDO).map(k=>card(k,`<pre class="pseudo">${esc(PSEUDO[k])}</pre><button class="btn ghost" data-act="copy" data-k="${k}">Copy pseudocode</button>`)).join('');
const pHist=()=>card('Execution history (saved in this browser)',hist.length?`<div class="scroll"><table><thead><tr><th>When</th><th>Warehouse</th><th>n</th><th>W</th><th>Max value</th><th>Fastest</th></tr></thead><tbody>${hist.map(h=>`<tr><td>${esc(h.t)}</td><td>${esc(h.name)}</td><td>${h.n}</td><td>${h.W}</td><td>${h.value}</td><td>${esc(h.rec)}</td></tr>`).join('')}</tbody></table></div><div class="controls"><button class="btn ghost" data-act="clearhist">Clear history</button></div>`:'<p class="muted">No runs yet. Use Run all three on the Comparison page.</p>');
const PAGES={overview:pOverview,input:pInput,dp:pDP,brute:pBrute,bt:pBT,cmp:pCmp,cx:pCx,learn:pLearn,hist:pHist};

/* ---------- render ---------- */
function drawSide(){$('#side').innerHTML=`<div class="brand"><div class="cube mini"><i></i><i></i><i></i><i></i><i></i><i></i></div>Warehouse<br>Optimization</div><nav>${NAV.map(n=>`<button class="${S.page===n[0]?'on':''}" data-act="nav" data-page="${n[0]}"><span class="gl">${n[2]}</span>${n[1]}</button>`).join('')}</nav>`;}
function draw(){
  const y=scrollY;$('#main').innerHTML=`<h1>${NAV.find(n=>n[0]===S.page)[1]}</h1>${PAGES[S.page]()}`;scrollTo(0,y);
  if(S.page==='bt'&&S.st.bt){const r=S.cache.bt;if(r)document.getElementById('n'+r.steps[S.st.bt.k].id)?.scrollIntoView({block:'nearest'});}
}
function copyText(t){try{navigator.clipboard.writeText(t)}catch(e){}const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(e){}a.remove();}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,d=S.data,p=b.dataset.p;
  if(a==='nav'){stopAll();S.page=b.dataset.page;drawSide();draw();scrollTo(0,0);return;}
  if(a==='play'){const s=st(p);if(s.play){s.play=false;clearInterval(s.t);}else play(p);}
  else if(a==='prev'){const s=st(p);s.k=Math.max(0,s.k-1);}
  else if(a==='next'){const s=st(p);s.k=Math.min(s.len-1,s.k+1);}
  else if(a==='reset'){const s=st(p);s.play=false;clearInterval(s.t);s.k=0;}
  else if(a==='add')setData({...d,items:[...d.items,{name:'',w:1,v:0}]});
  else if(a==='del')setData({...d,items:d.items.filter((_,j)=>j!==+b.dataset.i)});
  else if(a==='clear')setData({...d,items:[]});
  else if(a==='sample'){const n=+b.dataset.n;setData(n===4?{...d,W:5,items:SAMPLE.map(x=>({...x}))}:{...d,W:n===8?25:60,items:mk(n)});}
  else if(a==='random')setData({...d,W:30,items:Array.from({length:8},(_,i)=>({name:'P'+(i+1),w:1+Math.floor(Math.random()*9),v:5+Math.floor(Math.random()*60)}))});
  else if(a==='csv'){const t='Product,Weight,Value\n'+d.items.map(x=>`${x.name},${x.w},${x.v}`).join('\n'),l=document.createElement('a');l.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));l.download='warehouse.csv';l.click();return;}
  else if(a==='run')runAll();
  else if(a==='clearhist'){hist=[];try{localStorage.removeItem('wh_hist')}catch(e){}}
  else if(a==='copy'){copyText(PSEUDO[b.dataset.k]);b.textContent='Copied!';return;}
  draw();
});
document.addEventListener('input',e=>{
  const t=e.target,d=S.data;
  if(t.dataset.speed){const s=st(t.dataset.speed);s.sp=+t.value;if(s.play)play(t.dataset.speed);return;}
  if(t.dataset.cx){S.cx[t.dataset.cx]=Math.max(1,Math.min(200,+t.value||1));$('#cxout').innerHTML=cxOut();return;}
  if(t.dataset.w){d[t.dataset.w]=t.value;}else if(t.dataset.f){d.items[+t.dataset.i][t.dataset.f]=t.value;}else return;
  S.runs=null;S.cache={};S.st={};const e2=$('#errs');if(e2)e2.innerHTML=errsHtml();
});
drawSide();draw();

/* 3D tilt that follows the pointer */
document.addEventListener('mousemove',e=>{
  const c=e.target.closest('.card,.stat');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  if(e.target.closest('input,select,.scroll,.tree,table')){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg');return;}
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,k=c.classList.contains('stat')?12:3;
  c.style.setProperty('--ry',x*k+'deg');c.style.setProperty('--rx',-y*k+'deg');
  c.style.setProperty('--mx',(x+.5)*100+'%');c.style.setProperty('--my',(y+.5)*100+'%');});
document.addEventListener('mouseout',e=>{const c=e.target.closest('.card,.stat');
  if(c&&!c.contains(e.relatedTarget)){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg');}});
