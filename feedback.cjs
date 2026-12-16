const assert=require('node:assert/strict'),fs=require('node:fs'),LEVELS=require('./levels.json')
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8')+`
const tally={}
for(let a of levels){
 const memo=new Map()
 while(a.filter(Boolean).length>1){
  const [u,v]=solve(a,memo)
  for(let i=0;i<a.length;i++)for(const j of neighbors[a.length][i]){
   if(!pair(a,i,j))continue
   const b=merge(a,i,j)
   if(solve(b,memo))continue
   const d=diagnose(a,b,memo)
   assert.equal(d.from,i);assert.equal(d.to,j)
   assert(d.marked.every(k=>b[k]))
   tally[d.kind]=(tally[d.kind]||0)+1
  }
  a=merge(a,u,v)
 }
}
console.log(tally)
`)
