const assert=require('node:assert/strict'),fs=require('node:fs'),LEVELS=require('./levels.json')
const logs=[],stored=new Map(),nodes={}
const navigator={maxTouchPoints:5,vibrate:p=>logs.push(p)}
const localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}
function element(){return {children:[],dataset:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},removeAttribute(){},closest(){return this},setPointerCapture(){},replaceChildren(){this.children=[]},append(b){this.children.push(b)},querySelector:el,showModal(){},close(){}}}
function el(id){return nodes[id]??=element()}
const document={getElementById:el,createElement:element,elementFromPoint:x=>el('board').children[x]},window={},location={hash:''},setInterval=()=>{}
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').replace('/*PATH*/[]',fs.readFileSync('path.json','utf8').trim())+'\n'+fs.readFileSync('app.js','utf8')+`
// Fixed 3 × 3 boards the checks rely on, placed at the start of the catalogue
// (it is regenerated and sorted by difficulty); the 5 × 5 one is the two-finger demo.
const board_=(cells,at)=>{levels[at]=cells.split(',').map(Number);return at}
const B0=board_('64,2,2,32,4,2,16,4,2',0),B19=board_('8,16,64,4,8,8,4,8,8',1),B200=demo
function check(expected){assert.deepEqual(logs.splice(0),expected)}
load(B0)
tap(0);check([[26,45,26]])
tap(1);check([85])
el('undo').onclick()
feedback=0
tap(1);check([14])
load(B0)
tap(5);tap(8);check([14])
while(!finished)move(...solve(a,memo))
check([14,14,14,14,14,14,[20,40,20,40,55]])
load(B200)
function touch(id,i){return {pointerType:'touch',pointerId:id,clientX:i,clientY:0,target:board.children[i],button:0,timeStamp:id}}
board.onpointerdown(touch(1,21));board.onpointerup(touch(1,24));check([[26,45,26]])
for(const i of [21,24])board.onpointerdown(touch(i,i))
for(const i of [21,24])board.onpointerup(touch(i,i))
check([14])
el('vibrate').onclick();check([0])
assert.equal(read('muteVibration'),1)
load(B0);tap(5);tap(8);check([])
el('vibrate').onclick();check([14])
navigator.vibrate=()=>{throw Error('disabled')}
tap(4);tap(7);assert.equal(a[7],8)
console.log('Haptics OK')
`)
