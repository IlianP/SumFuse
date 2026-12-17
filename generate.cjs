// Generates the whole catalogue: 100 puzzles on 3 × 3, 300 on each board size
// from 4 × 4 to 7 × 7, then the experimental lab sets. Usage:
//   node generate.cjs          rewrite levels.json and grades.txt (dots 1–5)
//   node generate.cjs --sort   only reorder levels.json by difficulty
//   node generate.cjs --stats  print difficulty figures per collection
// Every collection and lab group is ordered from easy to hard.
// Puzzles are built backwards from a single tile, so every one is solvable.
// No puzzle is a turned or mirrored copy of another.
const fs=require('node:fs')
const navigator={languages:['de']},LEVELS=JSON.parse(fs.readFileSync(__dirname+'/levels.json','utf8'))
// The engine's functions (solve, merge, components, canPair, legalMoves) are
// declared in this scope by eval; its constants are handed over explicitly.
eval(fs.readFileSync(__dirname+'/i18n.js','utf8')+'\n'+fs.readFileSync(__dirname+'/game.js','utf8')+'\nglobalThis.engine={neighbors,collections,DEMO}')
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
// One big tile holds half of the total; the other half is spread around it
// with small numbers, so the board has to be built up towards the anchor.
function anchored(n,total,rand,exponent){
 const N=n*n,at=n%2&&rand()<.6?(N-1)/2:Math.floor(rand()*N),mask=full(n)
 mask[at]=0
 const a=carve(mask,total/2,rand,exponent,neighbors[N][at])
 if(a)a[at]=total/2
 return a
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
// The same key for all eight turned and mirrored copies of a board.
function key(a){
 const n=Math.sqrt(a.length),mirror=b=>b.map((_,i)=>b[Math.floor(i/n)*n+n-1-i%n])
 let best=null
 for(const b of [a,mirror(a)])for(let t=0;t<4;t++){
  const k=rotate(b,t).join()
  if(best===null||k<best)best=k
 }
 return best
}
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
   const moves=legalMoves(a),v=Math.min(...moves.map(([i])=>a[i]))
   const natural=moves.filter(([i,j])=>a[i]===v&&!obvious(merge(a,i,j)))
   const safe=natural.filter(m=>solve(merge(a,...m),memo))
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
 for(let k=0;k<count;k++){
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
  for(let k=0;k<count;k++){
   out.push(hardest(recipes[name](k),name==='traps'?24:10,rand,seen))
   process.stderr.write('.')
  }
  process.stderr.write(name+'\n')
 }
 return out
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

if(process.argv.includes('--stats'))stats(LEVELS)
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
