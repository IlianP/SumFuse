const navigator={languages:['de-DE']}
const assert=require('node:assert/strict')
const LEVELS=require('./levels.json')
const fs=require('fs'),os=require('node:os')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').replace("/*GRADES*/''",JSON.stringify(fs.readFileSync('grades.txt','utf8').trim())).replace('/*MIX*/[]',fs.readFileSync('mix.json','utf8').trim()).replace('/*PATH*/[]',fs.readFileSync('path.json','utf8').trim())+`
// Fixed 3 × 3 boards the checks rely on, placed at the start of the catalogue
// (it is regenerated and sorted by difficulty); the 5 × 5 one is the two-finger demo.
const board_=(cells,at)=>{levels[at]=cells.split(',').map(Number);return at}
const B0=board_('64,2,2,32,4,2,16,4,2',0),B19=board_('8,16,64,4,8,8,4,8,8',1),B200=demo
// The slow checks, one board each. The boards are shared out over all cores;
// every one is checked exactly once.
const lab=collections.at(-1),shared=[],sumsStart=1690
// Every puzzle is solvable and keeps its total on the way.
levels.forEach((a,i)=>shared.push(()=>{
 const ops=hasOps(a),goal=target(a)
 assert(i>=sumsStart||Number.isInteger(Math.log2(goal)))
 const memo=new Map()
 while(a.filter(Boolean).length>1){
  const [i,j]=solve(a,memo)
  assert(pair(a,i,j))
  a=merge(a,i,j)
  if(!ops)assert.equal(a.reduce((s,x)=>s+x),goal)
 }
 assert(a.includes(goal))
}))
// The pruned operator solver agrees with trying every move.
function brute(a,memo=new Map()){
 const k=a.join()
 if(memo.has(k))return memo.get(k)
 const left=a.filter(Boolean)
 let ok=left.length===1?left[0]>0:legalMoves(a).some(m=>brute(merge(a,...m),memo))
 memo.set(k,ok)
 return ok
}
for(const a of levels.slice(lab.start,lab.start+lab.count).filter(a=>hasOps(a)&&a.length<=16))shared.push(()=>{
 const memo=new Map()
 let b=a
 for(let s=0;s<4;s++){
  const moves=legalMoves(b)
  for(const m of moves)assert.equal(!!solve(merge(b,...m),memo),brute(merge(b,...m)))
  if(!moves.length)break
  b=merge(b,...moves[s%moves.length])
 }
 assert(!/undefined|NaN/.test(explainHint(a,solve(a),new Map())))
})
// ×2 and +2 puzzles: only one number can remain, whatever is played, so the
// goal is never wrong. Big boards are first played down to twelve tiles; the
// pruned solver agrees with trying every move there as well.
for(const a of levels.slice(sumsStart))shared.push(()=>{
 let b=a
 const memo=new Map(),goal=target(a,memo)
 while(b.filter(Boolean).length>12)b=merge(b,...solve(b,memo))
 for(const m of legalMoves(b))assert.equal(!!solve(merge(b,...m),memo),brute(merge(b,...m)))
 const seen=new Set([b.join()]),queue=[b]
 for(const x of queue){
  if(x.filter(Boolean).length===1)assert(x.includes(goal)||x.some(v=>v<0))
  for(const m of legalMoves(x)){
   const y=merge(x,...m),k=y.join()
   if(!seen.has(k)){seen.add(k);queue.push(y)}
  }
 }
 const [u,v]=solve(a,memo),wrong=legalMoves(a).find(m=>!solve(merge(a,...m),memo))
 assert(!/undefined|NaN/.test(explainHint(a,[u,v],memo)))
 if(wrong){const d=diagnose(a,merge(a,...wrong),memo);assert(d.title&&!/undefined|NaN/.test(d.text))}
})
// The ones group holds only small numbers, and the pruned solver agrees
// with trying every move on its 4 × 4 boards.
const [onesStart,onesCount]=lab.groups.reduce(([at,found],[name,n])=>found?[at,found]:name==='ones'?[at,n]:[at+n,0],[lab.start,0])
assert.equal(onesCount,20)
for(const a of levels.slice(onesStart,onesStart+onesCount))shared.push(()=>{
 assert(a.every(v=>v>=0&&v<=4)&&a.filter(v=>v===1).length>=a.filter(v=>v>1).length)
 if(a.length>16)return
 let b=a
 for(let s=0;s<3;s++){
  const moves=legalMoves(b),memo=new Map()
  for(const m of moves)assert.equal(!!solve(merge(b,...m),memo),brute(merge(b,...m)))
  b=merge(b,...moves[(s*7)%moves.length])
 }
})
if(!isMainThread){
 let done=0
 for(let k;(k=Atomics.add(workerData,0,1))<shared.length;done++)shared[k]()
 parentPort.postMessage(done)
}else{
assert(!pair(levels[B0],3,7))
assert(!pair([1,1,1,1],1,2))
assert(!pair([1,0,1,0,0,0,0,0,0],0,2))
assert(!solve(merge(levels[B0],1,2)))
// Collections cover the catalogue without gaps; sized ones are full boards,
// except for the gap puzzles at the end.
assert.deepEqual(collections.flatMap(c=>c.ids).sort((x,y)=>x-y),levels.map((_,i)=>i))
for(const c of collections){
 if(c.groups)assert.equal(c.groups.reduce((s,[,n])=>s+n,0),c.count)
 for(const a of c.ids.map(puzzle)){
  if(c.size){
   assert.equal(a.length,c.size*c.size)
   assert(levels.indexOf(a)>=1570||a.every(Boolean))
  }
  // Empty cells in a puzzle are fixed gaps; the tiles must stay connected.
  assert(components(a,Infinity).length===1)
 }
}
assert.equal(new Set(levels.map(a=>a.join())).size,levels.length)
// The 6 × 6 solver must not depend on 32-bit masks.
const wide=new Array(36).fill(0);wide[0]=wide[35]=2
assert.equal(solve(wide),false)
// Operator tiles: -2 doubles, -1 halves, in either direction; they never
// merge with each other and never halve a 1.
assert.deepEqual(merge([1,-2,0,0],0,1),[0,2,0,0])
assert.deepEqual(merge([1,-2,0,0],1,0),[2,0,0,0])
assert.deepEqual(merge([8,-1,0,0],0,1),[0,4,0,0])
assert(!pair([-2,-2,0,0],0,1))
assert(!pair([1,-1,0,0],0,1))
// The LinkedIn example: 1 ×2 1 / · 4 1 / 16 ×2 4 ends in 32.
const video=[1,-2,1,0,4,1,16,-2,4]
assert(solve(video))
assert.equal(target(video),32)
// +2 adds two either way round; with it numbers need not be powers of two.
assert.deepEqual(merge([1,-3,0,0],0,1),[0,3,0,0])
assert.deepEqual(merge([5,-3,0,0],1,0),[7,0,0,0])
assert(!pair([-2,-3,0,0],0,1))
assert(!pair([5,-1,0,0],0,1))
// The LinkedIn board of 27 Dec: three ×2 and three +2, it can only end in 48.
const sums=[5,6,-2,0,5,-2,3,-2,-3,3,-3,1,0,-3,1,1]
assert(solve(sums))
assert.equal(target(sums),48)
// The LinkedIn board of 26 Dec, 5 × 4: ones to fours scattered beside a wall
// of big numbers.
assert.equal(target([1,1,4,8,0,1,2,2,16,0,1,1,2,32,0,2,1,8,16,0,2,4,8,16,0]),128)
// Ones (LinkedIn, 19 Dec): 2 1 1 · / 1 1 1 1 / 2 1 1 1 / · 1 1 1 ends in 16.
const linkedIn=[2,1,1,0,1,1,1,1,2,1,1,1,0,1,1,1]
assert(solve(linkedIn))
// Leap and gap puzzles sit among the others of their size: ten of each more in
// every stage. Older puzzles keep their order and their stage, and the difficulty
// dots never go down (the two-finger demo closes the first 5 × 5 stage).
assert.equal(collections.reduce((s,c)=>s+c.count,0),1450)
assert.equal(mix.length,240)
for(const c of collections.filter(c=>c.leaps)){
 const older=i=>i<c.start+c.count,leap=i=>i>=1450&&i<1570
 assert.equal(c.layer,120)
 assert.deepEqual(c.ids.filter(older),Array.from({length:c.count},(_,k)=>c.start+k))
 for(let t=0;t<3;t++){
  const stage=c.ids.slice(t*c.layer,(t+1)*c.layer)
  assert.equal(stage.filter(older).length,c.stage)
  assert.equal(stage.filter(leap).length,10)
 }
 const row=c.ids.filter(i=>i!==demo).map(i=>Number(grades[i]))
 assert(row.every((g,k)=>!k||g>=row[k-1]),'not sorted by difficulty: '+c.id)
}
// Gap puzzles: fixed gaps but no empty row or column, many ones, a small total.
assert.equal(levels.length,1738)
for(const a of levels.slice(1570,sumsStart)){
 const n=Math.sqrt(a.length),tiles=a.filter(Boolean),gaps=a.length-tiles.length
 assert(gaps>=1&&gaps<=n-2)
 for(let r=0;r<n;r++)assert(a.slice(r*n,r*n+n).some(Boolean)&&a.some((v,i)=>v&&i%n===r))
 assert(tiles.filter(v=>v===1).length>=.4*tiles.length)
 assert(new Set(tiles).size>=3)
 assert(target(a)<=2**(n+2))
}
// The LinkedIn board of 22 Dec (one gap, eight ones) that inspired them.
assert(solve([1,1,1,2,1,0,2,2,1,4,8,4,1,1,1,2]))
// The levels: every puzzle once, harder from one forty to the next, no board
// size more than three times in a row, ×2 first, then +2, then both.
assert.equal(path.length,200)
assert.equal(new Set(path).size,200)
assert(path.every(i=>levels[i]&&!levels[i].includes(-1)))
const dotsOf=t=>path.slice(t*40,(t+1)*40).reduce((s,i)=>s+Number(grades[i]),0)
for(let t=1;t<5;t++)assert(dotsOf(t)>=dotsOf(t-1)&&(t>2||dotsOf(t)>dotsOf(t-1)))
assert(path.every((i,k)=>k<3||[1,2,3].some(d=>levels[path[k-d]].length!==levels[i].length)))
const first=code=>path.findIndex(i=>levels[i].includes(code))
assert.equal(first(-2),11)
assert.equal(first(-3),27)
assert.equal(path.filter(i=>hasOps(levels[i])).length,48)
assert.deepEqual(path.filter(i=>hasOps(levels[i])),lab.ids.slice(-48))
// One or two steps are missing in the middle of the ladder, and at least
// half of the board has to grow past the gap. No small part comes twice.
const smallParts=new Set()
for(const a of levels.slice(1450,1570)){
 const values=[...new Set(a)].sort((x,y)=>x-y),big=values.find((v,k)=>k&&v>2*values[k-1])
 assert(big,'no missing step in '+a)
 const small=a.map(v=>v<big?v:0)
 assert(2*small.filter(Boolean).length>=a.length)
 assert(!smallParts.has(small.join()))
 smallParts.add(small.join())
 assert(solve(a))
}
// The LinkedIn board of 21 Dec (no 8) that inspired them.
assert(solve([1,1,0,0,1,2,16,1,1,2,4,1,0,0,1,1]))
// Learn-mode hints name the partner, the direction and the dead ends.
const start=levels[B0],memo=new Map(),hint=solve(start,memo)
const text=explainHint(start,hint,memo)
assert.match(text,/Mit der anderen 2/)
assert.match(text,/Andersherum/)
assert.match(text,/6 von 8 möglichen Zügen/)
assert.equal(legalMoves(start).length,8)
for(const k of [5,105,250,320,400,445,465]){
 let a=levels[k].slice()
 const memo=new Map()
 for(let s=0;s<4;s++){
  const m=solve(a,memo)
  assert(!/undefined|NaN/.test(explainHint(a,m,memo)))
  a=merge(a,...m)
 }
}
const next=new Int32Array(new SharedArrayBuffer(4))
let open=os.availableParallelism(),checked=0
for(let n=open;n--;){
 const worker=new Worker(__filename,{workerData:next})
 // An assertion in a worker ends the whole test with an error.
 worker.on('error',error=>{throw error})
 worker.on('message',done=>{
  checked+=done
  if(--open)return
  assert.equal(checked,shared.length)
  console.log('OK',levels.length)
 })
}
}
`)
