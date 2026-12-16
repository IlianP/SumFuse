const navigator={languages:['de-DE']}
const assert=require('node:assert/strict'),fs=require('node:fs'),LEVELS=require('./levels.json')
const nodes={}
function element(){
 return {children:[],dataset:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},removeAttribute(){},closest(){return this},setPointerCapture(){},replaceChildren(){this.children=[]},append(b){this.children.push(b)},querySelector:el,showModal(){},close(){}}
}
function el(id){return nodes[id]??=element()}
const document={getElementById:el,createElement:element,elementFromPoint:x=>el('board').children[x]},window={},location={hash:'#5'},setInterval=()=>{}
const localStorage={getItem:()=>null,setItem(){}}
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8')+'\n'+fs.readFileSync('app.js','utf8')+`
// Fixed boards the checks rely on, found by content since the catalogue is sorted by difficulty.
const board_=cells=>{const i=levels.findIndex(a=>a.join()===cells);if(i<0)throw Error('missing board '+cells);return i}
const B0=board_('64,2,2,32,4,2,16,4,2'),B19=board_('8,16,64,4,8,8,4,8,8'),B200=board_('8,8,16,8,8,8,8,16,32,16,4,16,64,128,32,2,8,32,16,64,2,4,4,4,4')
const event=(id,i,time=0)=>({pointerType:'touch',pointerId:id,clientX:i,clientY:0,target:board.children[i],button:0,timeStamp:time})
function down(id,i,t){board.onpointerdown(event(id,i,t))}
function up(id,i){
 board.onpointerup(event(id,i))
 board.onlostpointercapture(event(id,i))
}
const row=[4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0]
assert.deepEqual(doubleMove(row,{i:0},{i:3}).next.slice(0,4),[0,8,8,0])
assert(doubleMove([2,2,2,0,0,0,0,0,0],{i:0},{i:2}).error)
assert(doubleMove([2,2,2,2,2,2,0,0,0],{i:0},{i:2}).error)
assert.deepEqual(doubleMove([2,2,0,4,4,0,0,0,0],{i:0},{i:3}).next,[0,4,0,0,8,0,0,0,0])
assert.deepEqual(doubleMove([4,4,0,4,4,0,0,0,0],{i:0},{i:4}).next,[0,8,0,8,0,0,0,0,0])
assert(doubleMove(row,{i:0},{i:1}).error)
assert(doubleMove(row,{i:0},{i:0}).error)
load(B200)
down(1,21);down(2,24,110);up(2,24)
assert.deepEqual(a,levels[B200])
up(1,21)
assert.deepEqual(a.slice(21),[0,8,8,0])
assert.equal(deadAt,-1)
assert.equal(el('round').textContent,'2 / 24 Züge')
assert.equal(historyList.length,1)
el('undo').onclick()
assert.deepEqual(a,levels[B200])
down(1,21);down(2,24,55);board.onpointercancel(event(1,21));up(2,24)
assert.deepEqual(a,levels[B200])
down(1,21);down(2,24,200);up(1,21);up(2,24)
assert.deepEqual(a,levels[B200])
down(1,21);down(2,24,60);up(1,22);up(2,23)
assert.deepEqual(a.slice(21),[0,8,8,0])
el('undo').onclick()
down(1,21);up(1,21);down(2,24);up(2,24)
assert.equal(historyList.length,2)
load(B19)
feedback=2
down(1,4);down(2,8,40);up(1,4);up(2,8)
assert.deepEqual(a.slice(4),[0,16,4,16,0])
assert.equal(deadAt,0)
assert(el('cause').textContent)
el('alarm').onclick()
assert.deepEqual(a,levels[B19])
let count=0,ambiguous=0
for(const cells of levels)for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){
 const p={i},q={i:j}
 const r=doubleMove(cells,p,q)
 const outcomes=new Set()
 for(const x of neighbors[cells.length][i])for(const y of neighbors[cells.length][j]){
  if(new Set([i,j,x,y]).size!==4||!pair(cells,i,x)||!pair(cells,j,y))continue
  const b=cells.slice()
  b[x]+=b[i];b[y]+=b[j];b[i]=b[j]=0
  outcomes.add(b.join())
 }
 assert.equal(!!r.next,outcomes.size===1)
 if(r.next){
  assert(outcomes.has(r.next.join()))
  assert.deepEqual(doubleMove(cells,q,p).next,r.next)
  count++
 }else if(outcomes.size>1)ambiguous++
}
console.log({count,ambiguous})
`)
