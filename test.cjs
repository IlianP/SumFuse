const assert=require('node:assert/strict')
const LEVELS=require('./levels.json')
eval(require('fs').readFileSync('i18n.js','utf8')+'\n'+require('fs').readFileSync('game.js','utf8')+`
assert(!pair(levels[0],3,7))
assert(!pair([1,1,1,1],1,2))
assert(!pair([1,0,1,0,0,0,0,0,0],0,2))
assert(!solve(merge(levels[0],1,2)))
for(let a of levels){
 const goal=a.length===9?128:a.length===16?256:512
 assert(a.every(Boolean))
 while(a.filter(Boolean).length>1){
  const [i,j]=solve(a)
  assert(pair(a,i,j))
  a=merge(a,i,j)
  assert.equal(a.reduce((s,x)=>s+x),goal)
 }
 assert(a.includes(goal))
}
console.log('OK',levels.length)
`)
