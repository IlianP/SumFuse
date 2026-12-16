const navigator={languages:['de-DE']}
const assert=require('node:assert/strict'),fs=require('node:fs'),LEVELS=require('./levels.json')
// Saved before the easy-to-hard order: progress goes, settings stay.
const nodes={},storage=new Map([['zt:tutorial','1'],['zt:best5','4000'],['zt:solved','2102'],['zt:last3','7'],['zt:index','5'],['zt:drills','[]'],['zt:language','de']])
function element(){
 return {children:[],dataset:{},attrs:{},style:{setProperty(){}},classList:{toggle(){}},
  setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]},removeAttribute(k){delete this.attrs[k]},
  replaceChildren(...c){this.children=c},append(...c){this.children.push(...c)},querySelector:el,
  showModal(){this.open=true},close(){this.open=false},focus(){}}
}
function el(id){return nodes[id]??=element()}
const document={getElementById:el,createElement:element},window={},location={hash:''},setInterval=()=>{}
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k),key:k=>[...storage.keys()][k],get length(){return storage.size}}
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8')+'\n'+fs.readFileSync('app.js','utf8')+`
// Fixed boards the checks rely on, found by content since the catalogue is sorted by difficulty.
const board_=cells=>{const i=levels.findIndex(a=>a.join()===cells);if(i<0)throw Error('missing board '+cells);return i}
assert(!storage.has('zt:best5')&&!storage.has('zt:solved')&&storage.get('zt:last3')!=='7'&&storage.get('zt:index')!=='5')
assert.equal(storage.get('zt:language'),'de')
assert.equal(storage.get('zt:catalogue'),'2')
assert(outdated('zt:best12')&&outdated('zt:solved3')&&outdated('zt:lastlab')&&!outdated('zt:feedback')&&!outdated('zt:catalogue'))
const B0=board_('64,2,2,32,4,2,16,4,2'),B19=board_('8,16,64,4,8,8,4,8,8'),B200=board_('8,8,16,8,8,8,8,16,32,16,4,16,64,128,32,2,8,32,16,64,2,4,4,4,4')
const play=()=>{while(!finished)move(...solve(a,memo))}
const menu=()=>{el('size').onclick();return el('size-menu').children}
const tabs=()=>el('level-tabs').children
const cells=()=>el('level-list').children.filter(x=>x.className==='level-grid').flatMap(g=>g.children)
assert.equal(index,0)
assert.equal(el('label').textContent,'Rätsel 1')
assert.match(el('size').innerHTML,/<b>3<\\/b>/)
// Solving on your own stores a best time; with a hint the puzzle still counts as solved.
play()
assert.equal(solvedState(0),2)
el('.primary').onclick()
assert.equal(index,1)
el('hint').onclick()
play()
assert.equal(solvedState(1),1)
assert.equal(storage.get('zt:solved')[1],'1')
el('.primary').onclick()
// The size menu offers every collection and switches to its first open puzzle.
const items=menu()
assert.equal(items.length,collections.length)
assert.equal(items[0].getAttribute('aria-checked'),'true')
assert.equal(el('size-menu').hidden,false)
items[3].onclick()
assert.equal(el('size-menu').hidden,true)
assert.equal(index,300)
assert.equal(a.length,36)
assert.match(el('size').innerHTML,/<b>6<\\/b>/)
el('next').onclick()
assert.equal(index,301)
// Back on 3 × 3 the last puzzle played there returns, not puzzle 301 of another size.
menu()[0].onclick()
assert.equal(index,2)
menu()[3].onclick()
assert.equal(index,301)
// The overview opens on the current collection and marks progress.
menu()[0].onclick()
el('label').onclick()
assert(el('levels').open)
assert.equal(tabs().length,collections.length)
assert.equal(tabs()[0].getAttribute('aria-selected'),'true')
assert.match(tabs()[0].innerHTML,/2\\/100/)
assert.equal(cells().length,100)
assert.equal(cells()[0].dataset.state,2)
assert.equal(cells()[1].dataset.state,1)
assert.equal(cells()[2].getAttribute('aria-current'),'true')
assert.match(el('level-summary').textContent,/2 von 100 gelöst · 1 mit Tipp · Ø Bestzeit/)
assert.equal(el('level-next').textContent,'Nächstes offenes: Rätsel 3')
// Lab tab: five named groups of 20, numbered within each group.
const lab=collections.length-1,labStart=collections[lab].start
tabs()[lab].onclick()
assert.equal(cells().length,100)
assert.equal(cells()[20].textContent,1)
assert.deepEqual(el('level-list').children.filter(x=>x.children.length===1).map(h=>h.textContent),['Formen','Lücken','Kaskaden','Fallen','Anker'])
cells()[22].onclick()
assert(!el('levels').open)
assert.equal(index,labStart+22)
assert.equal(el('label').textContent,'Lücken 3')
// Gaps of the original puzzle are hidden, emptied cells are not.
assert(board.children.some(b=>b.className.includes('void')))
assert.equal(board.children.filter(b=>b.className.includes('void')).length,levels[labStart+22].filter(v=>!v).length)
el('prev').onclick();el('prev').onclick();el('prev').onclick()
assert.equal(el('label').textContent,'Formen 20')
load(labStart+99)
assert.equal(el('label').textContent,'Anker 20')
el('next').onclick()
assert.equal(index,labStart)
// Nerd mode lists possible and solvable moves.
assert.equal(el('nerd').textContent,'')
el('nerd-toggle').onclick()
assert.equal(read('nerd'),1)
const moves=legalMoves(a).length,safe=legalMoves(a).filter(m=>solve(merge(a,...m),memo)).length
assert.equal(el('nerd').textContent,moves+' möglich · '+safe+' lösbar')
el('nerd-toggle').onclick()
assert.equal(el('nerd').textContent,'')
// Learn-mode hints explain the move; warning mode keeps them short.
load(B0)
el('hint').onclick()
assert.equal(note.textContent,'Tipp · 2 nach links ←')
el('feedback').value='2';el('feedback').onchange()
el('hint').onclick()
assert.match(note.textContent,/^Tipp · 2 nach links ←\\nMit der anderen 2/)
assert.equal(note.dataset.explain,'yes')
// Practice positions from big boards survive a reload.
drills=[{index:300,cells:levels[300].slice()}]
updateDrills()
assert.equal(JSON.parse(storage.get('zt:drills'))[0].index,300)
// Solving all 100 puzzles of a size reveals them again, turned by 90°.
assert.deepEqual(rotate([1,2,3,4,5,6,7,8,9],1),[7,4,1,8,5,2,9,6,3])
assert.deepEqual(rotate(levels[7],4),levels[7])
load(0)
const four=collections[1]
assert.equal(turns(four),1)
for(let i=four.start;i<four.start+99;i++)markSolved(i,1)
load(four.start+99)
assert.equal(firstOpen(four),four.start+99)
el('nerd-toggle').onclick()
let t=0;performance.now=()=>t
while(!finished){t+=1500;move(...solve(a,memo))}
assert.equal(turns(four),2)
assert(el('p').textContent.includes(' · 1,5 s/Zug.'))
assert.match(el('p').textContent,/Neu freigeschaltet: Rätsel 101–200/)
el('.primary').onclick()
assert.equal(index,four.start+TURN)
assert.equal(el('label').textContent,'Rätsel 101')
assert.deepEqual(a,rotate(levels[four.start],1))
el('prev').onclick()
assert.equal(index,four.start+99)
el('label').onclick()
assert(tabs()[1].innerHTML.includes('100/200'))
assert.equal(cells().length,200)
assert.equal(cells()[100].textContent,101)
assert.equal(el('level-next').textContent,'Nächstes offenes: Rätsel 101')
// Importing a saved game keeps the better result of both devices.
const merged=mergeSave({'zt:best3':'5000','zt:solved':'210','zt:feedback':'1','zt:drills':JSON.stringify([{index:1,cells:[1]}])},
 {'zt:best3':'4000','zt:best9':'7000','zt:solved':'0122','zt:feedback':'2','other':'x','zt:drills':JSON.stringify([{index:1,cells:[1]},{index:2,cells:[2]}])})
assert.deepEqual(merged,{'zt:best3':'4000','zt:best9':'7000','zt:solved':'2122','zt:feedback':'2','zt:drills':JSON.stringify([{index:1,cells:[1]},{index:2,cells:[2]}])})
console.log('Collections, progress, overview and nerd mode OK')
`)
