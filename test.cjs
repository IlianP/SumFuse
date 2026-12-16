const navigator={languages:['de-DE']}
const assert=require('node:assert/strict')
const LEVELS=require('./levels.json')
eval(require('fs').readFileSync('i18n.js','utf8')+'\n'+require('fs').readFileSync('game.js','utf8')+`
// Fixed boards the checks rely on, found by content since the catalogue is sorted by difficulty.
const board_=cells=>{const i=levels.findIndex(a=>a.join()===cells);if(i<0)throw Error('missing board '+cells);return i}
const B0=board_('64,2,2,32,4,2,16,4,2'),B19=board_('8,16,64,4,8,8,4,8,8'),B200=board_('8,8,16,8,8,8,8,16,32,16,4,16,64,128,32,2,8,32,16,64,2,4,4,4,4')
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
 const goal=a.reduce((s,x)=>s+x)
 assert(Number.isInteger(Math.log2(goal)))
 const memo=new Map()
 while(a.filter(Boolean).length>1){
  const [i,j]=solve(a,memo)
  assert(pair(a,i,j))
  a=merge(a,i,j)
  assert.equal(a.reduce((s,x)=>s+x),goal)
 }
 assert(a.includes(goal))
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
