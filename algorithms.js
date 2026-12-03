// Pure algorithm modules. rec=true records every step for the visualizers; rec=false is the lean timed run.
const SAMPLE=[{name:'A',w:1,v:10},{name:'B',w:2,v:15},{name:'C',w:3,v:40},{name:'D',w:2,v:20}];
const mk=n=>Array.from({length:n},(_,i)=>({name:String.fromCharCode(65+i%26)+(i>25?Math.floor(i/26):''),w:2+(i*7)%9,v:10+(i*13)%50}));
const prep=d=>({W:Number(d.W),items:d.items.map(x=>({name:x.name.trim(),w:Number(x.w),v:Number(x.v)}))});
function validate(d){
  const e=[],W=Number(d.W),seen=new Set();
  if(!(W>0)||!Number.isInteger(W))e.push('Capacity must be a positive whole number.');
  if(!d.items.length)e.push('Add at least one product.');
  d.items.forEach((x,i)=>{
    const n=x.name.trim().toLowerCase(),w=Number(x.w),v=Number(x.v);
    if(!n)e.push(`Row ${i+1}: product name is empty.`);
    else if(seen.has(n))e.push(`Row ${i+1}: "${x.name}" appears twice. Each product can be selected only once.`);
    seen.add(n);
    if(!(w>0)||!Number.isInteger(w))e.push(`Row ${i+1}: weight must be a positive whole number.`);
    if(x.v===''||!(v>=0))e.push(`Row ${i+1}: value must be 0 or more.`);
  });
  return e;
}
const names=(items,idx)=>idx.length?idx.map(i=>items[i].name).join(', '):'None';

function dp(items,W,rec=false){
  const n=items.length,t=Array.from({length:n+1},()=>new Array(W+1).fill(0)),steps=[];let ops=0;
  for(let i=1;i<=n;i++){const {w,v}=items[i-1];
    for(let c=0;c<=W;c++){
      const skip=t[i-1][c],fits=w<=c,take=fits?t[i-1][c-w]+v:null,inc=fits&&take>skip;ops++;
      t[i][c]=inc?take:skip;
      if(rec)steps.push({kind:'cell',i,c,skip,take,val:t[i][c],choice:inc?'include':'exclude'});
    }}
  let c=W;const picked=[];
  for(let i=n;i>0;i--){const inc=t[i][c]!==t[i-1][c];
    if(rec)steps.push({kind:'trace',i,c,inc,val:t[i][c]});
    if(inc){picked.push(i-1);c-=items[i-1].w;}}
  return {value:t[n][W],picked:picked.reverse(),steps,ops,states:n*(W+1),mem:(n+1)*(W+1)*8};
}

function brute(items,W,rec=false){
  const n=items.length,steps=[];let best=0,bestMask=0,valid=0,ops=0;
  for(let m=0;m<(1<<n);m++){
    let w=0,v=0;
    for(let i=0;i<n;i++){ops++;if((m>>i)&1){w+=items[i].w;v+=items[i].v;}}
    const ok=w<=W,nb=ok&&v>best;if(ok)valid++;if(nb){best=v;bestMask=m;}
    if(rec)steps.push({m,w,v,ok,nb,best,bestMask});
  }
  const picked=[...Array(n).keys()].filter(i=>(bestMask>>i)&1);
  return {value:best,picked,steps,ops,valid,total:1<<n,mem:n*8,bestMask};
}

// Genuine recursive backtracking: include/exclude, prune as soon as weight > W, undo on return.
function backtrack(items,W,rec=false){
  const n=items.length,nodes=[],steps=[];let best=0,bestSet=[],bestId=-1,calls=0,pruned=0;
  const emit=(id,status,msg)=>{if(rec)steps.push({id,status,msg,bestId,bestV:best});};
  function go(i,w,v,set,parent,label,depth){
    const id=calls++;
    if(rec)nodes.push({id,parent,label,depth,w,v,set:[...set],i});
    if(w>W){pruned++;emit(id,'pruned','Branch pruned: adding this product exceeds warehouse capacity.');return;}
    if(i===n){
      if(v>best){best=v;bestSet=[...set];bestId=id;emit(id,'best',`Leaf reached with value ${v}. New best solution found.`);}
      else emit(id,'leaf',`Leaf reached with value ${v}. Not better than the best (${best}).`);
      return;
    }
    emit(id,'valid',`Weight ${w} ≤ ${W}, so this branch is promising. Deciding on ${items[i].name}.`);
    set.push(i);go(i+1,w+items[i].w,v+items[i].v,set,id,'Include '+items[i].name,depth+1);
    set.pop();                                   // undo the selection when returning
    go(i+1,w,v,set,id,'Exclude '+items[i].name,depth+1);
  }
  go(0,0,0,[],-1,'Start',0);
  return {value:best,picked:bestSet,steps,nodes,ops:calls,calls,pruned,explored:calls-pruned,mem:n*16};
}

function timeIt(fn,reps){let r,min=Infinity;
  for(let k=0;k<reps;k++){const t=performance.now();r=fn();min=Math.min(min,performance.now()-t);}
  return {...r,ms:min};}
