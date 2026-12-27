const navigator={languages:['de-DE']}
const assert=require('node:assert/strict'),fs=require('node:fs')
const nodes={},storage=new Map([['zt:tutorial','1']])
function element(){return {children:[],dataset:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},replaceChildren(){this.children=[]},append(b){this.children.push(b)},querySelector:el,showModal(){},close(){}}}
function el(id){return nodes[id]??=element()}
const document={getElementById:el,createElement:element},window={},location={hash:''},setInterval=()=>{}
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
const LEVELS=require('./levels.json')
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').replace('/*PATH*/[]',fs.readFileSync('path.json','utf8').trim())+'\n'+fs.readFileSync('app.js','utf8')+`
// Fixed 3 × 3 boards the checks rely on, placed at the start of the catalogue
// (it is regenerated and sorted by difficulty); the 5 × 5 one is the two-finger demo.
const board_=(cells,at)=>{levels[at]=cells.split(',').map(Number);return at}
const B0=board_('64,2,2,32,4,2,16,4,2',0),B19=board_('8,16,64,4,8,8,4,8,8',1),B200=demo
function finishBoard(){
 let original=index
 while(!finished&&index===original){
  const [i,j]=solve(a,memo)
  tap(i);if(selected===i)tap(j)
 }
}
load(B0)
assert(quick)
tap(1)
assert.equal(deadAt,0)
assert.equal(el('cause').textContent,'Sackgasse')
function changeFeedback(v){
 el('feedback').value=String(v)
 el('feedback').onchange()
}
changeFeedback(2)
assert.equal(el('cause').textContent,'Falsche Richtung')
assert.equal(board.children[1].dataset.arrow,'→')
changeFeedback(0)
assert.equal(el('game').dataset.alert,'no')
assert.equal(el('cause').textContent,'')
assert(!el('note').textContent.includes('Sackgasse'))
assert.equal(el('practice').textContent,'Fehlertraining')
move(4,7)
el('undo').onclick()
assert.equal(deadAt,0)
assert.equal(historyList.length,1)
changeFeedback(2)
el('alarm').onclick()
assert.deepEqual(a,levels[B0])
changeFeedback(1)
tap(1)
assert.equal(drills.length,1)
move(4,7)
assert.equal(historyList.length,2)
assert.equal(drills.length,1)
$('undo').onclick()
assert.deepEqual(a,levels[B0])
assert.equal(assisted,false)
tap(5);tap(8)
const saved=a.slice(),clock=start
$('practice').onclick()
el('.primary').onclick()
assert(review)
assert.deepEqual(a,levels[B0])
$('hint').onclick()
finishBoard()
assert.equal(drills.length,1)
el('.primary').onclick()
finishBoard()
assert.equal(drills.length,0)
el('.primary').onclick()
assert(!review)
assert.equal(start,clock)
assert.deepEqual(a,saved)
assert.equal(historyList.length,1)
assert.equal(storage.has('zt:best'+B0),false)
load(B0)
tap(0)
assert.equal(historyList.length,0)
tap(5);tap(8)
assert.equal(a[8],4)
assert.equal(historyList.length,1)
tap(2)
assert.equal(a[1],4)
assert.equal(historyList.length,2)
load(B0)
$('quick').onclick()
tap(2)
assert.equal(historyList.length,0)
tap(1)
assert.equal(a[1],4)
assert.equal(read('manual'),1)
$('quick').onclick()
assert.equal(read('manual'),0)
// After the last open puzzle of a size comes its first one again.
for(const c of collections.slice(0,3)){
 const base=c.ids[0],end=c.ids[visible(c)-1]
 load(end,null,c)
 $('hint').onclick()
 finishBoard()
 assert(finished&&assisted)
 assert.equal(read(recordKey),0)
 $('reset').onclick()
 assert.equal(index,end)
 assert(!assisted)
 finishBoard()
 assert(finished&&read('best'+(end))>0)
 // The solved board stays until the celebration ends or a tap skips it.
 assert.equal(index,end)
 skipCheer()
 assert.equal(index,base)
 assert(!finished&&result)
 assert.equal(read('index'),base)
}
let worst=0
for(const level of levels.slice(200)){
 const now=performance.now()
 solve(level)
 worst=Math.max(worst,performance.now()-now)
}
console.log('Practice and records OK, worst initial solve (ms)',worst)
`)
