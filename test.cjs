const navigator={languages:['de-DE']}
const assert=require('node:assert/strict')
const LEVELS=require('./levels.json')
eval(require('fs').readFileSync('i18n.js','utf8')+'\n'+require('fs').readFileSync('game.js','utf8')+`
// Fixed 3 × 3 boards the checks rely on, placed at the start of the catalogue
// (it is regenerated and sorted by difficulty); the 5 × 5 one is the two-finger demo.
const board_=(cells,at)=>{levels[at]=cells.split(',').map(Number);return at}
const B0=board_('64,2,2,32,4,2,16,4,2',0),B19=board_('8,16,64,4,8,8,4,8,8',1),B200=demo
assert(!pair(levels[B0],3,7))
assert(!pair([1,1,1,1],1,2))
assert(!pair([1,0,1,0,0,0,0,0,0],0,2))
assert(!solve(merge(levels[B0],1,2)))
// Collections cover the catalogue without gaps; sized ones are full boards.
const last=collections.at(-1)
assert.equal(last.start+last.count,levels.length)
for(const c of collections){
 if(c.groups)assert.equal(c.groups.reduce((s,[,n])=>s+n,0),c.count)
 for(const a of levels.slice(c.start,c.start+c.count)){
  if(c.size){
   assert.equal(a.length,c.size*c.size)
   assert(a.every(Boolean))
  }
  // Empty cells in a puzzle are fixed gaps; the tiles must stay connected.
  assert(components(a,Infinity).length===1)
 }
}
assert.equal(new Set(levels.map(a=>a.join())).size,levels.length)
// The 6 × 6 solver must not depend on 32-bit masks.
const wide=new Array(36).fill(0);wide[0]=wide[35]=2
assert.equal(solve(wide),false)
for(let a of levels){
 const ops=hasOps(a),goal=target(a)
 assert(Number.isInteger(Math.log2(goal)))
 const memo=new Map()
 while(a.filter(Boolean).length>1){
  const [i,j]=solve(a,memo)
  assert(pair(a,i,j))
  a=merge(a,i,j)
  if(!ops)assert.equal(a.reduce((s,x)=>s+x),goal)
 }
 assert(a.includes(goal))
}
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
// The pruned operator solver agrees with trying every move.
function brute(a,memo=new Map()){
 const k=a.join()
 if(memo.has(k))return memo.get(k)
 const left=a.filter(Boolean)
 let ok=left.length===1?left[0]>0:legalMoves(a).some(m=>brute(merge(a,...m),memo))
 memo.set(k,ok)
 return ok
}
const lab=collections.at(-1)
for(const a of levels.slice(lab.start,lab.start+lab.count).filter(a=>hasOps(a)&&a.length<=16)){
 const memo=new Map()
 let b=a
 for(let s=0;s<4;s++){
  const moves=legalMoves(b)
  for(const m of moves)assert.equal(!!solve(merge(b,...m),memo),brute(merge(b,...m)))
  if(!moves.length)break
  b=merge(b,...moves[s%moves.length])
 }
 assert(!/undefined|NaN/.test(explainHint(a,solve(a),new Map())))
}
// Ones (LinkedIn, 19 Dec): 2 1 1 · / 1 1 1 1 / 2 1 1 1 / · 1 1 1 ends in 16.
const linkedIn=[2,1,1,0,1,1,1,1,2,1,1,1,0,1,1,1]
assert(solve(linkedIn))
// The ones group holds only small numbers, and the pruned solver agrees
// with trying every move on its 4 × 4 boards.
const [onesStart,onesCount]=lab.groups.reduce(([at,found],[name,n])=>found?[at,found]:name==='ones'?[at,n]:[at+n,0],[lab.start,0])
assert.equal(onesCount,20)
for(const a of levels.slice(onesStart,onesStart+onesCount)){
 assert(a.every(v=>v>=0&&v<=4)&&a.filter(v=>v===1).length>=a.filter(v=>v>1).length)
 if(a.length>16)continue
 let b=a
 for(let s=0;s<3;s++){
  const moves=legalMoves(b),memo=new Map()
  for(const m of moves)assert.equal(!!solve(merge(b,...m),memo),brute(merge(b,...m)))
  b=merge(b,...moves[(s*7)%moves.length])
 }
}
const leapStart=onesStart+onesCount
// Leaps (LinkedIn, 21 Dec): 1 1 · · / 1 2 16 1 / 1 2 4 1 / · · 1 1 has no 8.
assert(solve([1,1,0,0,1,2,16,1,1,2,4,1,0,0,1,1]))
// In the leap group at least one step between the smallest and the largest
// number is missing: nothing on the board equals twice the largest small
// number. No two boards share their small numbers, nor with a ones board.
const smallParts=new Set(levels.slice(onesStart,leapStart).map(a=>a.join()))
assert.deepEqual(lab.groups.at(-1),['leap',20])
assert.equal(leapStart+20,levels.length)
for(const a of levels.slice(leapStart)){
 const values=[...new Set(a.filter(Boolean))].sort((x,y)=>x-y)
 const jump=values.findIndex((v,k)=>k&&v>2*values[k-1])
 assert(jump>0,'no missing step in '+a)
 const small=a.map(v=>v<values[jump]?v:0).join()
 assert(!smallParts.has(small),'small numbers repeat in '+a)
 smallParts.add(small)
 assert(solve(a))
 if(a.length>16)continue
 let b=a
 for(let s=0;s<3;s++){
  const moves=legalMoves(b),memo=new Map()
  for(const m of moves)assert.equal(!!solve(merge(b,...m),memo),brute(merge(b,...m)))
  b=merge(b,...solve(b))
 }
 assert(!/undefined|NaN/.test(explainHint(a,solve(a),new Map())))
}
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
console.log('OK',levels.length)
`)
