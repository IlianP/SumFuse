const navigator={languages:['de-DE']}
const assert=require('node:assert/strict'),fs=require('node:fs'),LEVELS=require('./levels.json')
const nodes={},storage=new Map()
let pending=null,clock=0
const performance={now:()=>clock}
function element(){return {children:[],dataset:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},removeAttribute(){},replaceChildren(){this.children=[]},append(b){this.children.push(b)},querySelector:el,showModal(){this.open=true},close(){this.open=false}}}
function el(id){return nodes[id]??=element()}
const document={getElementById:el,createElement:element},window={},location={hash:''},setInterval=()=>{}
const setTimeout=f=>{pending=f;return 1},clearTimeout=()=>{pending=null}
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,String(v))}
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').replace('/*PATH*/[]',fs.readFileSync('path.json','utf8').trim())+'\n'+fs.readFileSync('app.js','utf8')+`
function flush(){const f=pending;pending=null;assert(f);f()}
// New players are offered the tutorial once, without forcing it.
assert(el('modal').open)
assert.equal(storage.get('zt:tutorial'),'1')
assert.equal(el('.primary').textContent,'Tutorial starten')
assert.equal(el('again').textContent,'Überspringen')
el('.primary').onclick()
assert.equal(lesson,0)
assert.deepEqual(a,lessons[0].cells)
assert.equal(feedback,2)
assert.equal(el('round').textContent,'Schritt 1 / 3')
assert.equal(el('practice').textContent,'Tutorial beenden')
assert.equal(el('game').dataset.lesson,'yes')
tap(4)
assert.equal(a[5],4)
assert(finished)
assert.match(note.textContent,/verdoppelt/)
// Restarting a solved step cancels the pending advance.
$('reset').onclick()
assert.equal(pending,null)
assert.equal(lesson,0)
assert(!finished)
tap(4)
flush()
// Merging the wrong way splits the board and is explained, but not stored for practice.
assert.equal(lesson,1)
tap(1)
assert.equal(deadAt,0)
assert.equal(el('cause').textContent,'Brett geteilt')
assert.equal(drills.length,0)
el('alarm').onclick()
assert.deepEqual(a,lessons[1].cells)
tap(0);tap(1);tap(2)
assert(finished)
flush()
assert.equal(lesson,2)
tap(3)
assert.equal(selected,3)
tap(4)
assert.equal(a[4],4)
while(!finished)move(...solve(a,memo))
flush()
assert.equal(lesson,null)
assert.equal(feedback,1)
// New players start at level 1.
assert.deepEqual(a,levels[path[0]])
assert.equal(el('label').textContent,'Level 1')
assert.equal(el('h2').textContent,'Bereit!')
assert.equal(storage.get('zt:index'),String(path[0]))
assert.equal(read('best'+path[0]),0)
// The tutorial can be replayed from the rules and left at any time; the game resumes.
clock=1000
move(...solve(a,memo))
const game=a.slice()
clock=6000
el('help').onclick()
assert(el('rules').open)
el('tutorial-start').onclick()
assert(!el('rules').open)
assert.equal(lesson,0)
clock=36000
el('practice').onclick()
assert.equal(lesson,null)
// Time spent in the tutorial does not count for the paused puzzle.
assert.equal(elapsed,5000)
assert.equal(start,31000)
tick()
assert.equal(elapsed,5000)
assert.deepEqual(a,game)
assert.equal(historyList.length,1)
assert.equal(el('game').dataset.lesson,'no')
console.log('Tutorial OK')
`)
