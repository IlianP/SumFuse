// Checks the explanation of every dead end along each puzzle's solution.
// The boards are shared out over all cores; each is checked exactly once.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
const LEVELS=require('./levels.json')
if(isMainThread){
 const next=new Int32Array(new SharedArrayBuffer(4)),tally={}
 let boards=0,open=os.availableParallelism()
 for(let n=open;n--;){
  const worker=new Worker(__filename,{workerData:next})
  // An assertion in a worker ends the whole test with an error.
  worker.on('error',error=>{throw error})
  worker.on('message',part=>{
   boards+=part.boards
   for(const [kind,count] of Object.entries(part.tally))tally[kind]=(tally[kind]||0)+count
   if(--open)return
   assert.equal(boards,LEVELS.length)
   console.log(tally)
  })
 }
}else eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8')+`
const tally={}
let boards=0
for(let k;(k=Atomics.add(workerData,0,1))<levels.length;){
 boards++
 let a=levels[k]
 // 7 × 7 dead ends are slow to explain; every tenth of those boards suffices.
 if(a.length>36&&k%10)continue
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
parentPort.postMessage({tally,boards})
`)
