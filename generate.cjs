// Generates the whole catalogue: 100 puzzles on 3 × 3, 300 on each board size
// from 4 × 4 to 7 × 7, then the experimental lab sets. Usage:
//   node generate.cjs          rewrite levels.json and grades.txt (dots 1–5)
//   node generate.cjs --sort   only reorder levels.json by difficulty
//   node generate.cjs --stats  print difficulty figures per collection
//   node generate.cjs --ops    only (re)build the lab groups appended later
//                              (×2, ÷2, ones) and grade them against the catalogue
//   node generate.cjs --leaps  only (re)build the leap puzzles of 4 × 4 to 7 × 7
//                              and their places by difficulty (mix.json); run it
//                              after any of the rebuilds above
//   node generate.cjs --gaps   the same for the gap puzzles
//   node generate.cjs --sums   only (re)build the ×2 and +2 puzzles made for the
//                              levels; needed again after --leaps or --gaps
//   node generate.cjs --path   only choose the levels (path.json); run it last
// Every collection and lab group is ordered from easy to hard.
// Puzzles are built backwards from a single tile, so every one is solvable.
// No puzzle is a turned or mirrored copy of another.
const fs=require('node:fs')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
const navigator={languages:['de']},LEVELS=JSON.parse(fs.readFileSync(__dirname+'/levels.json','utf8'))
// The engine's functions (solve, merge, components, canPair, legalMoves) are
// declared in this scope by eval; its constants are handed over explicitly.
eval(fs.readFileSync(__dirname+'/i18n.js','utf8')+'\n'+fs.readFileSync(__dirname+'/game.js','utf8').replace('/*MIX*/[]',fs.readFileSync(__dirname+'/mix.json','utf8').trim())+'\nglobalThis.engine={neighbors,collections,DEMO}')
const {neighbors,collections,DEMO}=engine

function random(seed){
 return ()=>{
  seed=seed+0x6D2B79F5|0
  let t=Math.imul(seed^seed>>>15,1|seed)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)/4294967296
 }
}
function pick(rand,weights){
 let r=rand()*weights.reduce((s,w)=>s+w,0),k=0
 while(k<weights.length-1&&r>=weights[k])r-=weights[k++]
 return k
}
const shape=rows=>rows.join('').split('').map(c=>c==='#'?1:0)
const full=n=>new Array(n*n).fill(1)
// Rings are two cells wide: on a one-cell ring the solution is a forced cascade.
const shapes=[
 ['.####.','######','##..##','##..##','######','.####.'],
 ['######','######','##....','##....','######','######'],
 ['######','######','##..##','##..##','######','######'],
 ['..##..','..##..','######','######','..##..','..##..'],
 ['##..##','##..##','######','######','##..##','##..##'],
 ['######','.####.','..##..','..##..','.####.','######'],
 ['#####','#####','##.##','#####','#####'],
 ['..#..','.###.','#####','.###.','..#..'],
 ['######','#....#','######','######','#....#','######'],
 ['###...','###...','######','######','...###','...###']
].map(shape)

// Split one tile into two halves on an empty neighbor until the mask is full.
// exponent>0 prefers splitting large tiles (balanced), <0 small ones (cascades).
function carve(mask,total,rand,exponent,starts){
 const N=mask.length,adj=neighbors[N],cells=mask.flatMap((m,i)=>m?[i]:[])
 starts=starts||cells
 for(let attempt=0;attempt<200;attempt++){
  const a=new Array(N).fill(0)
  a[starts[Math.floor(rand()*starts.length)]]=total
  for(let s=1;s<cells.length;s++){
   const options=[]
   for(let i=0;i<N;i++)if(a[i]>1)for(const j of adj[i])if(mask[j]&&!a[j])options.push([i,j])
   if(!options.length)break
   const e=exponent()
   const [i,j]=options[pick(rand,options.map(([i])=>a[i]**e))]
   a[i]=a[j]=a[i]/2
  }
  if(cells.every(i=>a[i]))return a
 }
 return null
}
// Like carve, but some splits leave an operator behind: a number x comes
// from x/2 and a ×2 tile, from 2x and a ÷2 tile or from x-2 and a +2 tile,
// in either cell.
function carveOps(mask,total,rand,exponent,ops,cap){
 const N=mask.length,adj=neighbors[N],cells=mask.flatMap((m,i)=>m?[i]:[])
 for(let attempt=0;attempt<200;attempt++){
  const a=new Array(N).fill(0),plan=new Array(cells.length).fill(0)
  // Steps that place an operator, spread over the whole build-up.
  const slots=Array.from({length:cells.length-1},(_,k)=>k+1).sort(()=>rand()-.5)
  ops.forEach((o,k)=>plan[slots[k]]=o)
  a[cells[Math.floor(rand()*cells.length)]]=total
  for(let s=1;s<cells.length;s++){
   const o=plan[s],options=[]
   for(let i=0;i<N;i++)if(a[i]>0&&(o===-1?a[i]*2<=cap:o===-3?a[i]>2:a[i]%2===0))for(const j of adj[i])if(mask[j]&&!a[j])options.push([i,j])
   if(!options.length)break
   const e=exponent()
   const [i,j]=options[pick(rand,options.map(([i])=>a[i]**e))]
   const v=o===-3?a[i]-2:o===-1?a[i]*2:a[i]/2
   if(!o)a[i]=a[j]=v
   else if(rand()<.5){a[j]=v;a[i]=o}
   else{a[i]=v;a[j]=o}
  }
  if(cells.every(i=>a[i])&&ops.every(o=>a.includes(o)))return a
 }
 return null
}
// Like carve, but no number strictly between low and high may stay on the
// board: a tile inside that band is always split next. The small numbers
// then match none of the big ones and have to grow past the missing steps
// among themselves. Most attempts get stuck, so callers retry.
function carveLeap(mask,total,rand,low,high){
 const N=mask.length,adj=neighbors[N],cells=mask.flatMap((m,i)=>m?[i]:[])
 const band=v=>v>low&&v<high
 for(let attempt=0;attempt<300;attempt++){
  const a=new Array(N).fill(0)
  a[cells[Math.floor(rand()*cells.length)]]=total
  for(let s=1;s<cells.length;s++){
   let options=[]
   for(let i=0;i<N;i++)if(a[i]>1)for(const j of adj[i])if(mask[j]&&!a[j])options.push([i,j])
   if(a.some(band))options=options.filter(([i])=>band(a[i]))
   if(!options.length)break
   const e=.1+.9*rand()
   const [i,j]=options[pick(rand,options.map(([i])=>a[i]**e))]
   a[i]=a[j]=a[i]/2
  }
  if(cells.every(i=>a[i])&&!a.some(band)&&a.some(v=>v>=high)&&a.some(v=>v&&v<=low))return a
 }
 return null
}
// Every number a board can end with. Without halving tiles the first move of
// a smallest number can always be played first (see solveOps), so following
// one smallest number finds them all.
function finals(a,memo=new Map()){
 const id=a.join()
 if(memo.has(id))return memo.get(id)
 const out=new Set(),numbers=a.filter(v=>v>0),min=Math.min(...numbers)
 if(a.filter(Boolean).length===1){if(numbers.length)out.add(min)}
 else if(numbers.length&&components(a,Infinity).length===1){
  let best=null
  for(let k=0;k<a.length;k++)if(a[k]===min){
   const own=neighbors[a.length][k].filter(j=>a[j]&&fits(min,a[j])).flatMap(j=>[[k,j],[j,k]])
   if(!best||own.length<best.length)best=own
  }
  for(const m of best)for(const v of finals(merge(a,...m),memo))out.add(v)
 }
 memo.set(id,out)
 return out
}
// One big tile holds half of the total; the other half is spread around it
// with small numbers, so the board has to be built up towards the anchor.
function anchored(n,total,rand,exponent){
 const N=n*n,at=n%2&&rand()<.6?(N-1)/2:Math.floor(rand()*N),mask=full(n)
 mask[at]=0
 const a=carve(mask,total/2,rand,exponent,neighbors[N][at])
 if(a)a[at]=total/2
 return a
}
// Boards of ones (and a few twos), built top-down: a tile of value v at cell
// p stands for a connected region whose tiles add up to v. The region is cut
// into two connected halves worth v/2, one holding p, the other a neighbor q
// of p. Played forward, each half fuses to one tile and the two meet at p
// and q. Random masks rarely allow this, so callers retry.
function bisect(mask,total,rand){
 const adj=neighbors[mask.length],cells=mask.flatMap((m,i)=>m?[i]:[])
 if(cells.length>total)return null
 const a=new Array(mask.length).fill(0)
 const connected=set=>{
  const seen=new Set([set.values().next().value])
  for(const k of seen)for(const j of adj[k])if(set.has(j)&&!seen.has(j))seen.add(j)
  return seen.size===set.size
 }
 function split(region,p,v){
  if(region.size===1){a[p]=v;return true}
  const s=region.size,lo=Math.max(1,s-v/2),hi=Math.min(v/2,s-1),qs=adj[p].filter(j=>region.has(j))
  for(let t=0;t<30;t++){
   // Halves of about equal size keep slack on both sides; compact growth
   // avoids thin strips, which cannot fuse to one tile.
   const q=qs[Math.floor(rand()*qs.length)],size=Math.min(hi,Math.max(lo,Math.round(s/2+(rand()-.5)*s/4)))
   const part=new Set([q]),front=adj[q].filter(j=>region.has(j)&&j!==p)
   while(part.size<size&&front.length){
    const j=front.splice(pick(rand,front.map(j=>(1+adj[j].filter(k=>part.has(k)).length)**3)),1)[0]
    if(part.has(j))continue
    part.add(j)
    for(const k of adj[j])if(region.has(k)&&k!==p&&!part.has(k))front.push(k)
   }
   if(part.size<size)continue
   const rest=new Set([...region].filter(i=>!part.has(i)))
   if(connected(rest)&&split(rest,p,v/2)&&split(part,q,v/2))return true
   for(const i of region)a[i]=0
  }
  return false
 }
 return split(new Set(cells),cells[Math.floor(rand()*cells.length)],total)?a:null
}
// Turns a square board by 90° clockwise, the given number of times.
function rotate(a,turns){
 const n=Math.sqrt(a.length)
 for(let t=0;t<turns;t++){
  const b=new Array(a.length)
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)b[c*n+n-1-r]=a[r*n+c]
  a=b
 }
 return a.slice()
}
// All eight turned and mirrored copies of a board, and one key for them.
function copies(a){
 const n=Math.sqrt(a.length),mirror=a.map((_,i)=>a[Math.floor(i/n)*n+n-1-i%n])
 return [a,mirror].flatMap(b=>[0,1,2,3].map(t=>rotate(b,t)))
}
function key(a){return copies(a).map(b=>b.join()).reduce((x,y)=>y<x?y:x)}
// The number of cells in which two boards differ, however they are turned.
function distance(a,b){return Math.min(...copies(a).map(c=>c.reduce((s,v,i)=>s+(v!==b[i]),0)))}
function connectedMask(mask){
 const adj=neighbors[mask.length],start=mask.indexOf(1),seen=new Set([start])
 for(const k of seen)for(const j of adj[k])if(mask[j]&&!seen.has(j))seen.add(j)
 return seen.size===mask.filter(Boolean).length
}
function holes(n,share,rand){
 for(;;){
  const mask=full(n),order=mask.map((_,i)=>i).sort(()=>rand()-.5)
  let left=Math.round(n*n*share)
  for(const i of order){
   if(!left)break
   mask[i]=0
   if(connectedMask(mask))left--
   else mask[i]=1
  }
  if(!left)return mask
 }
}
const totalFor=cells=>2**Math.round(Math.log2(cells*14))

// A dead end is obvious when the board shows it right away: a gap splits
// the tiles, a number has no possible partner or a group cannot pair up.
function obvious(cells){
 if(hasOps(cells)){
  // Operators change the total: only gaps and a stranded smallest number count.
  if(components(cells,Infinity).length>1)return true
  const numbers=cells.filter(v=>v>0)
  if(cells.includes(-1)||!numbers.length)return false
  const min=Math.min(...numbers)
  return cells.some((v,k)=>v===min&&!neighbors[cells.length][k].some(j=>cells[j]&&fits(v,cells[j])))
 }
 const goal=cells.reduce((s,v)=>s+v,0)
 if(components(cells,goal).length>1)return true
 for(let v=1;v<goal;v*=2)for(const group of components(cells,v)){
  const sum=group.reduce((s,i)=>s+cells[i],0)
  if(group.length===1||sum%(2*v))return true
  if(group.every(i=>cells[i]===v)&&!canPair(group,cells.length))return true
 }
 return false
}
// Plays smallest numbers first and avoids every obvious dead end, otherwise
// at random. Returns its chance to finish (importance sampling) and the share
// of steps that hide a non-obvious trap among those moves.
function difficulty(level,runs=24,seed=1){
 const rand=random(seed),memo=new Map()
 let chance=0,steps=0,deep=0
 for(let r=0;r<runs;r++){
  let a=level.slice(),log=0
  while(a.filter(Boolean).length>1){
   const moves=legalMoves(a),v=Math.min(...moves.flatMap(([i,j])=>[a[i],a[j]]).filter(x=>x>0))
   // With operators the autopilot also plays the smallest number into an operator.
   let natural=moves.filter(([i,j])=>(a[i]===v||a[j]===v&&a[i]<0)&&!obvious(merge(a,i,j)))
   let safe=natural.filter(m=>solve(merge(a,...m),memo))
   // A halving tile can make the smallest-first rule fail: then any move goes.
   if(!safe.length){natural=moves;safe=moves.filter(m=>solve(merge(a,...m),memo))}
   steps++
   if(safe.length<natural.length)deep++
   log+=Math.log(safe.length/natural.length)
   a=merge(a,...safe[Math.floor(rand()*safe.length)])
  }
  chance+=Math.exp(log)
 }
 return {chance:chance/runs,deep:deep/steps}
}
// Draws candidates and keeps the one the careful autopilot finds hardest.
function hardest(make,count,rand,seen){
 let best=null
 for(let k=0;k<count||!best;k++){
  const a=make()
  if(!a||seen.has(key(a)))continue
  const d=difficulty(a,16,Math.floor(rand()*1e9))
  const score=d.chance-d.deep/4
  if(!best||score<best.score)best={a,score}
 }
 seen.add(key(best.a))
 return best.a
}

// One number per puzzle: how unlikely the careful autopilot gets through
// (natural log, capped at a millionth) plus the share of steps with a hidden trap.
function grade(level){
 const d=difficulty(level,48,7)
 return -Math.log(Math.max(d.chance,1e-6))+8*d.deep
}
const scoreOf=new Map()
// Sorts each collection and lab group from easy to hard; ties keep their order.
function sortByDifficulty(levels){
 const out=levels.slice()
 for(const c of collections){
  let at=c.start
  for(const [,count] of c.groups||[[c.id,c.count]]){
   const part=out.slice(at,at+count).map((a,k)=>({a,k,g:grade(a)}))
   for(const p of part)scoreOf.set(p.a.join(),p.g)
   part.sort((x,y)=>x.g-y.g||x.k-y.k)
   part.forEach((p,k)=>out[at+k]=p.a)
   at+=count
   process.stderr.write('.')
  }
 }
 process.stderr.write('\n')
 return out
}

// The two-finger demo (link #5) has to be playable from the start, so it
// moves to the end of the first 5 × 5 stage if sorting put it later.
function keepDemo(levels){
 const c=collections.find(c=>c.size===5),at=levels.findIndex(a=>a.join()===DEMO),last=c.start+c.stage-1
 if(at>last)levels.splice(last,0,...levels.splice(at,1))
 return levels
}

function build(){
 const out=[],seen=new Set(),rand=random(2026)
 const balanced=()=>.1+.9*rand()
 const distinct=(a,k)=>a&&new Set(a.filter(Boolean)).size>=k?a:null
 // Neighbors with equal numbers, counted from both sides.
 const twins=a=>a.reduce((s,v,i)=>s+neighbors[a.length][i].filter(j=>a[j]===v).length,0)
 // One recipe per size: the target doubles with each size, larger boards need
 // more distinct numbers, small ones a cap on ready-made pairs.
 const sizes=[[3,128,4,10],[4,256,4,14],[5,512,4,20],[6,1024,5,Infinity],[7,2048,6,Infinity]]
 for(const [n,total,values,cap] of sizes){
  const c=collections.find(c=>c.size===n)
  // Small boards are often trivial: draw a larger pool and keep the hardest.
  // 3 × 3 has only about 350 distinct boards, half of them trivial, so it
  // keeps the 100 hardest of all it finds.
  const pool=c.count*({3:3,4:2}[n]||1),drawn=[]
  // The two-finger demo board is part of the 5 × 5 set.
  if(n===5){const a=DEMO.split(',').map(Number);seen.add(key(a));drawn.push(a)}
  for(let tries=0;drawn.length<pool;){
   if(++tries>pool*2000){
    if(drawn.length<c.count)throw Error(n+' × '+n+': only '+drawn.length+' distinct puzzles')
    break
   }
   const a=distinct(carve(full(n),total,rand,balanced),values)
   if(!a||twins(a)>cap||seen.has(key(a)))continue
   seen.add(key(a));drawn.push(a)
  }
  if(pool>c.count)out.push(...drawn.map(a=>({a,g:grade(a)})).sort((x,y)=>y.g-x.g).slice(0,c.count).map(x=>x.a))
  else out.push(...drawn)
  process.stderr.write(n+' × '+n+'\n')
 }
 const lab=collections.find(c=>c.id==='lab')
 const recipes={
  shapes:k=>()=>{const mask=shapes[k%shapes.length];return distinct(carve(mask,totalFor(mask.filter(Boolean).length),rand,balanced),4)},
  gaps:k=>()=>{const n=k%2?6:5,mask=holes(n,.2+.12*rand(),rand);return distinct(carve(mask,totalFor(mask.filter(Boolean).length),rand,balanced),4)},
  cascade:k=>()=>{const n=k%2?5:4;return distinct(carve(full(n),n===4?1024:2048,rand,()=>-1+.8*rand()),6)},
  traps:()=>()=>distinct(carve(full(5),512,rand,balanced),4),
  anchor:k=>()=>{const n=3+k%3;return distinct(anchored(n,[32,64,128][n-3],rand,balanced),3)}
 }
 for(const [name,count] of lab.groups){
  if(opRecipes[name])continue
  for(let k=0;k<count;k++){
   out.push(hardest(recipes[name](k),name==='traps'?24:10,rand,seen))
   process.stderr.write('.')
  }
  process.stderr.write(name+'\n')
 }
 return out
}

// Groups appended after the first lab release: ×2 on 3 × 3 to 5 × 5, then
// ×2 with ÷2 on small boards, then boards of ones.
const withNumbers=a=>a&&new Set(a.filter(v=>v>0)).size>=3?a:null
const opRecipes={
 double:(k,rand)=>{
  const n=[3,3,3,3,3,3,4,4,4,4,4,4,4,5,5,5,5,5,5,5][k]
  const ops=n===3?[-2,...(k%2?[-2]:[])]:n===4?[-2,-2]:[-2,-2,...(k%2?[-2]:[])]
  return ()=>withNumbers(carveOps(full(n),{3:64,4:256,5:512}[n],rand,()=>.1+.9*rand(),ops,1024))
 },
 halve:(k,rand)=>{
  const n=k<5?3:4
  return ()=>withNumbers(carveOps(full(n),n===3?64:256,rand,()=>.1+.9*rand(),[-2,-1],n===3?128:512))
 },
 // Almost only ones, a few twos and fixed gaps: 4 × 4 adds up to 16, 5 × 5
 // to 32. Every number is equal, so only the shape of the pairs decides.
 ones:k=>{
  const [n,gaps]=[[4,0],[4,1],[4,1],[4,1],[4,2],[4,2],[4,2],[4,2],[4,2],[4,3],[4,3],[4,3],[4,3],[4,3],[5,1],[5,1],[5,1],[5,2],[5,2],[5,3]][k]
  const rand=onesRand
  return ()=>{
   for(;;){
    const mask=gaps?holes(n,gaps/(n*n),rand):full(n)
    // A gap across a whole row or column only makes the board smaller.
    const lines=Array.from({length:n},(_,r)=>[mask.slice(r*n,r*n+n),mask.filter((_,i)=>i%n===r)])
    if(lines.flat().some(line=>!line.some(Boolean)))continue
    const a=bisect(mask,n===4?16:32,rand)
    if(a&&a.filter(v=>v===1).length>=a.filter(v=>v>1).length)return a
   }
  }
 }
}
// The ones group draws from its own stream, so the operator groups before it
// come out exactly as before.
const onesRand=random(2028)
function buildOps(levels){
 const lab=collections.find(c=>c.id==='lab'),seen=new Set(levels.map(key)),rand=random(2027),out=[]
 for(const [name,count] of lab.groups){
  if(!opRecipes[name])continue
  for(let k=0;k<count;k++){
   out.push(hardest(opRecipes[name](k,rand),{halve:8,ones:4}[name]||12,name==='ones'?onesRand:rand,seen))
   process.stderr.write('.')
  }
  process.stderr.write(name+'\n')
 }
 return out
}

// Leap puzzles: like the others of their size, but one or two steps of the
// number ladder are missing (LinkedIn, 21 Dec: 1, 2 and 4 around a 16, no 8).
// The small numbers have to grow past the gap among themselves first.
function smallPart(a){
 const values=[...new Set(a)].sort((x,y)=>x-y),big=values.find((v,k)=>k&&v>2*values[k-1])
 return a.map(v=>v<big?v:0)
}
function leapPool(size,seed,count){
 const rand=random(seed),out=[],top={4:256,5:512,6:1024,7:2048}[size]
 while(out.length<count){
  const total=top/2**Math.floor(rand()*(size===4?4:3)),low=2**Math.floor(rand()*(size-1))
  const a=carveLeap(full(size),total,rand,low,low*(rand()<.7?4:8))
  // At least half of the board has to grow past the gap.
  if(a&&2*smallPart(a).filter(Boolean).length>=a.length)out.push({a,g:grade(a)})
 }
 return out
}
const inWorker=data=>new Promise((done,fail)=>new Worker(__filename,{workerData:data}).on('message',done).on('error',fail))
// Runs the jobs on all cores; the result does not depend on their number.
async function spread(jobs){
 const out=[],queue=jobs.map((job,k)=>[job,k])
 await Promise.all(Array.from({length:Math.max(1,require('node:os').availableParallelism())},async()=>{
  for(let next;(next=queue.shift());)out[next[1]]=await inWorker(next[0])
 }))
 return out
}
// Gap puzzles (LinkedIn, 22 Dec: fifteen tiles around one gap, eight of them
// ones, adding up to 32): fixed gaps, many ones and a small total.
function gapPool(size,seed,count){
 const rand=random(seed),out=[],top={4:32,5:64,6:128,7:256}[size]
 while(out.length<count){
  const mask=holes(size,(1+Math.floor(rand()*(size-2)))/(size*size),rand)
  // A gap across a whole row or column only makes the board smaller.
  if(Array.from({length:size},(_,r)=>r).some(r=>!mask.some((m,i)=>m&&i%size===r)||!mask.some((m,i)=>m&&Math.floor(i/size)===r)))continue
  const a=carve(mask,top*(rand()<.7?1:2),rand,()=>.1+.9*rand())
  if(!a||a.filter(v=>v===1).length<.4*a.filter(Boolean).length||new Set(a.filter(Boolean)).size<3)continue
  out.push({a,g:grade(a)})
 }
 return out
}
// The kinds of puzzles mixed into the sizes later, in catalogue order: worker
// runs and candidates per run by size, first seed, what must not repeat, and
// whether two of a kind have to differ in at least as many cells as a row has.
const MIXED={
 leaps:{pool:leapPool,runs:{4:[8,400],5:[8,120],6:[8,50],7:[8,30]},seed:2100,marks:a=>[key(a),key(smallPart(a))]},
 gaps:{pool:gapPool,runs:{4:[8,300],5:[8,80],6:[12,30],7:[12,25]},seed:3100,marks:a=>[key(a)],apart:true}
}
// Rebuilds one kind. Everything before it stays; kinds after it are dropped,
// because their places depend on it.
async function buildMixed(kind){
 const {runs,seed,marks,apart}=MIXED[kind],kinds=Object.keys(MIXED),before=kinds.slice(0,kinds.indexOf(kind))
 const sized=collections.filter(c=>c[kind]),base=collections.reduce((s,c)=>s+c.count+before.reduce((n,b)=>n+(c[b]||0),0),0)
 const kept=LEVELS.slice(0,base),seen=new Set(kept.flatMap(marks))
 const parts=[],pools=sized.flatMap(c=>Array.from({length:runs[c.size][0]},(_,k)=>({kind,size:c.size,seed:seed+100*c.size+k,count:runs[c.size][1]})))
 for(let at=0;at<base;at+=20)parts.push({grade:kept.slice(at,at+20)})
 // The slow big boards go first so that no core idles at the end.
 const done=await spread([...pools.slice().reverse(),...parts])
 const drawn=done.slice(0,pools.length).reverse(),scores=done.slice(pools.length).flat()
 // The dots keep their meaning: fifths of the catalogue before the later lab groups.
 const main=scores.slice(0,collections.find(c=>c.id==='lab').start+100).sort((x,y)=>x-y),cuts=[1,2,3,4].map(q=>main[Math.floor(q*main.length/5)])
 const levels=[],digits=[],places=[]
 for(const c of sized){
  const pool=pools.flatMap((p,k)=>p.size===c.size?drawn[k]:[]),chosen=[]
  const order=c.ids.filter(i=>i<base),stages=c.count/c.stage,layer=order.length/stages,score=p=>scores[order[p]]
  for(let t=0;t<stages;t++){
   // Every stage gets the same number, each as hard as the puzzles around
   // it, so the size stays sorted and no older puzzle changes its stage.
   const first=t*layer,low=score(first),high=t+1<stages?score(first+layer):score(order.length-1)
   const share=c[kind]/stages,fits=pool.filter(p=>p.g>=low&&p.g<high)
   for(let q=0;q<share;q++){
    const goal=score(first+Math.floor((q+.5)*layer/share))
    fits.sort((x,y)=>Math.abs(x.g-goal)-Math.abs(y.g-goal))
    const k=fits.findIndex(p=>!marks(p.a).some(m=>seen.has(m))&&!(apart&&chosen.some(o=>distance(o.a,p.a)<c.size)))
    if(k<0)throw Error(c.id+': too few '+kind+' for stage '+(t+1)+' ('+fits.length+')')
    const [p]=fits.splice(k,1)
    for(const m of marks(p.a))seen.add(m)
    chosen.push({...p,t})
   }
   process.stderr.write(c.id+' stage '+(t+1)+': '+fits.length+' left\n')
  }
  chosen.sort((x,y)=>x.t-y.t||x.g-y.g)
  chosen.forEach((p,k)=>{
   let at=p.t*layer
   while(at<(p.t+1)*layer&&score(at)<=p.g)at++
   levels.push(p.a)
   digits.push(1+cuts.filter(x=>p.g>=x).length)
   places.push(at+k)
  })
 }
 const mix=JSON.parse(fs.readFileSync(__dirname+'/mix.json','utf8')).slice(0,base-collections.reduce((s,c)=>s+c.count,0))
 fs.writeFileSync(__dirname+'/levels.json',JSON.stringify([...kept,...levels])+'\n')
 fs.writeFileSync(__dirname+'/grades.txt',fs.readFileSync(__dirname+'/grades.txt','utf8').trim().slice(0,base)+digits.join('')+'\n')
 fs.writeFileSync(__dirname+'/mix.json',JSON.stringify([...mix,...places])+'\n')
 console.log('levels',base+levels.length)
}

// The levels: STEPS puzzles of every size and kind, getting harder step by
// step. Felt effort is the grade plus a little for every tile, because longer
// puzzles also take more overview.
const STEPS=200
const effort=(a,g)=>g+a.filter(Boolean).length/12
const goalAt=level=>2.2+17.3*(level-1)/(STEPS-1)
// Every fourth level from 12 on has operator tiles (LinkedIn, 27 Dec: three
// ×2 and three +2 on 4 × 4). First a single ×2, then a single +2, then both,
// more and more of them. Each entry: board size, gaps, ×2 tiles, +2 tiles.
const sumLevel=k=>12+4*k
function sumRecipe(k){
 if(k<4)return [3,0,1,0]
 if(k<8)return [3,0,0,1]
 if(k<14)return k%2?[4,0,1,1]:[3,0,1,1]
 if(k<24)return [[4,1,2,1],[4,0,1,2],[4,2,2,2],[4,0,2,2],[5,1,1,1]][k%5]
 if(k<36)return [[4,1,2,2],[5,2,2,2],[4,2,3,3],[5,0,1,2]][k%4]
 return [[5,2,3,3],[5,1,2,2],[4,0,3,3],[5,3,3,3]][k%4]
}
// The candidate whose effort is closest to its level; its end is unique, so
// the goal shown above the board is the only number that can remain.
function sumPuzzle(k){
 const rand=random(4100+k),[n,gaps,twice,plus]=sumRecipe(k),goal=goalAt(sumLevel(k))
 const ops=[...new Array(twice).fill(-2),...new Array(plus).fill(-3)]
 let best=null
 for(let tries=0;tries<150&&!(best?.off<.1);tries++){
  const total=[1,3,5][Math.floor(rand()*3)]*2**(n+Math.floor(rand()*3))
  const a=withNumbers(carveOps(gaps?holes(n,gaps/(n*n),rand):full(n),total,rand,()=>.1+.9*rand(),ops,0))
  if(!a||finals(a).size!==1)continue
  const g=grade(a),off=Math.abs(effort(a,g)-goal)
  if(!best||off<best.off)best={a,g,off}
 }
 return best
}
const gradeAll=async levels=>{
 const jobs=[]
 for(let at=0;at<levels.length;at+=20)jobs.push({grade:levels.slice(at,at+20)})
 return (await spread(jobs)).flat()
}
async function buildSums(){
 const lab=collections.find(c=>c.id==='lab'),count=lab.late[0][1],base=lab.ids.at(-1)+1-count,kept=LEVELS.slice(0,base)
 // The slow big boards go first so that no core idles at the end.
 const drawn=(await spread(Array.from({length:count},(_,k)=>({sum:count-1-k})))).reverse()
 const main=(await gradeAll(kept.slice(0,lab.start+100))).sort((x,y)=>x-y),cuts=[1,2,3,4].map(q=>main[Math.floor(q*main.length/5)])
 if(new Set([...kept,...drawn.map(p=>p.a)].map(key)).size!==base+count)throw Error('repeated puzzle')
 fs.writeFileSync(__dirname+'/levels.json',JSON.stringify([...kept,...drawn.map(p=>p.a)])+'\n')
 fs.writeFileSync(__dirname+'/grades.txt',fs.readFileSync(__dirname+'/grades.txt','utf8').trim().slice(0,base)+drawn.map(p=>1+cuts.filter(x=>p.g>=x).length).join('')+'\n')
 console.log('furthest from its level:',Math.max(...drawn.map(p=>p.off)).toFixed(2))
 console.log('levels',base+count)
}
async function buildPath(){
 const lab=collections.find(c=>c.id==='lab'),count=lab.late[0][1],sums=lab.ids.slice(-count)
 const scores=await gradeAll(LEVELS),rand=random(5100),chosen=[]
 const free=LEVELS.flatMap((a,i)=>hasOps(a)?[]:[{i,n:a.length,e:effort(a,scores[i])}])
 const last=(n,back)=>chosen.length>=back&&LEVELS[chosen.at(-back)].length===n
 for(let level=1;level<=STEPS;level++){
  const k=sums.findIndex((_,k)=>sumLevel(k)===level)
  if(k>=0){chosen.push(sums[k]);continue}
  // The nearest puzzle of every board size, then the size that fits best and
  // was not played just before.
  const goal=goalAt(level),options=[9,16,25,36,49].flatMap(n=>{
   const near=free.filter(p=>p.n===n).sort((x,y)=>Math.abs(x.e-goal)-Math.abs(y.e-goal))[0]
   return near?[{...near,cost:3*Math.abs(near.e-goal)+(last(n,1)?1.5:0)+(last(n,2)?.7:0)+rand()}]:[]
  })
  const p=options.reduce((x,y)=>y.cost<x.cost?y:x)
  free.splice(free.findIndex(x=>x.i===p.i),1)
  chosen.push(p.i)
 }
 fs.writeFileSync(__dirname+'/path.json',JSON.stringify(chosen)+'\n')
 for(let at=0;at<STEPS;at+=20){
  const part=chosen.slice(at,at+20)
  console.log('levels',at+1,'to',at+20,'· effort',part.map(i=>effort(LEVELS[i],scores[i])).reduce((s,x)=>s+x/20,0).toFixed(1),'· sizes',part.map(i=>Math.sqrt(LEVELS[i].length)+(hasOps(LEVELS[i])?'*':'')).join(' '))
 }
}

function stats(levels){
 for(const c of collections){
  const parts=c.groups||[[c.id,c.count]]
  let at=c.start
  for(const [name,count] of parts){
   const rows=levels.slice(at,at+count).map(a=>difficulty(a))
   at+=count
   const median=k=>rows.map(r=>r[k]).sort((x,y)=>x-y)[rows.length>>1]
   console.log(name.padEnd(8),'autopilot finishes',(100*median('chance')).toFixed(1)+' %','· steps with hidden traps',(100*median('deep')).toFixed(0)+' %')
  }
 }
}

if(!isMainThread)parentPort.postMessage(workerData.grade?workerData.grade.map(grade):workerData.sum!==undefined?sumPuzzle(workerData.sum):MIXED[workerData.kind].pool(workerData.size,workerData.seed,workerData.count))
else if(process.argv.includes('--leaps'))buildMixed('leaps')
else if(process.argv.includes('--gaps'))buildMixed('gaps')
else if(process.argv.includes('--sums'))buildSums()
else if(process.argv.includes('--path'))buildPath()
else if(process.argv.includes('--ops')){
 // Keeps every other puzzle and its dots; the operator groups are graded
 // against the cuts of the existing catalogue.
 const lab=collections.find(c=>c.id==='lab')
 const base=lab.start+lab.groups.filter(([name])=>!opRecipes[name]).reduce((s,[,n])=>s+n,0)
 const kept=LEVELS.slice(0,base),fresh=buildOps(kept),scores=kept.map(grade).sort((x,y)=>x-y)
 const cuts=[1,2,3,4].map(q=>scores[Math.floor(q*scores.length/5)])
 const out=[],digits=[]
 let at=0
 for(const [name,count] of lab.groups.filter(([name])=>opRecipes[name])){
  const part=fresh.slice(at,at+count).map((a,k)=>({a,k,g:grade(a)})).sort((x,y)=>x.g-y.g||x.k-y.k)
  at+=count
  out.push(...part.map(p=>p.a))
  digits.push(...part.map(p=>1+cuts.filter(c=>p.g>=c).length))
 }
 fs.writeFileSync(__dirname+'/levels.json',JSON.stringify([...kept,...out,...LEVELS.slice(base+out.length)])+'\n')
 const dots=fs.readFileSync(__dirname+'/grades.txt','utf8').trim()
 fs.writeFileSync(__dirname+'/grades.txt',dots.slice(0,base)+digits.join('')+dots.slice(base+out.length)+'\n')
 console.log('levels',kept.length+out.length)
}
else if(process.argv.includes('--stats'))stats(LEVELS)
else{
 const levels=keepDemo(sortByDifficulty(process.argv.includes('--sort')?LEVELS:build()))
 fs.writeFileSync(__dirname+'/levels.json',JSON.stringify(levels)+'\n')
 // Dots shown in the game: 1 to 5 by fifths of the whole catalogue, so they
 // compare across sizes. One digit per puzzle.
 const scores=levels.map(a=>scoreOf.get(a.join())),sorted=scores.slice().sort((x,y)=>x-y)
 const cuts=[1,2,3,4].map(q=>sorted[Math.floor(q*sorted.length/5)])
 fs.writeFileSync(__dirname+'/grades.txt',scores.map(g=>1+cuts.filter(c=>g>=c).length).join('')+'\n')
 console.log('levels',levels.length)
}
