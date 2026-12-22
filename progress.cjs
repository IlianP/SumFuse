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
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').replace("/*GRADES*/''",JSON.stringify(fs.readFileSync('grades.txt','utf8').trim())).replace('/*MIX*/[]',fs.readFileSync('mix.json','utf8').trim())+'\n'+fs.readFileSync('app.js','utf8')+`
assert(!storage.has('zt:best5')&&!storage.has('zt:solved')&&storage.get('zt:last3')!=='7'&&storage.get('zt:index')!=='5')
assert.equal(storage.get('zt:language'),'de')
assert.equal(storage.get('zt:catalogue'),'3')
assert(outdated('zt:best12')&&outdated('zt:solved3')&&outdated('zt:lastlab')&&!outdated('zt:feedback')&&!outdated('zt:catalogue'))
// Fixed 3 × 3 boards the checks rely on, placed at the start of the catalogue
// (it is regenerated and sorted by difficulty); the 5 × 5 one is the two-finger demo.
const board_=(cells,at)=>{levels[at]=cells.split(',').map(Number);return at}
const B0=board_('64,2,2,32,4,2,16,4,2',0),B19=board_('8,16,64,4,8,8,4,8,8',1),B200=demo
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
// Straight into the next puzzle; the outcome stays below the board until the first move.
assert.equal(index,0)
assert.match(note.textContent,/^Neue Bestzeit: /)
skipCheer()
assert.equal(index,1)
assert.equal(historyList.length,0)
assert.equal(start,null)
assert.match(note.textContent,/^Neue Bestzeit: /)
assert.equal(el('replay').hidden,false)
el('replay').onclick()
assert.equal(index,0)
assert.equal(el('replay').hidden,true)
storage.set('zt:best0','1000');load(0);move(...solve(a,memo));start-=5000;play()
assert.match(note.textContent,/^Geschafft: 00:05,.\\nBestzeit 00:01,0 · 8 Züge$/)
// Choosing another puzzle meanwhile wins over the celebration.
el('next').onclick()
assert.equal(index,1)
assert.equal(cheer,null)
assert.equal(result,null)
el('hint').onclick()
play()
assert.equal(solvedState(1),1)
assert.equal(storage.get('zt:solved')[1],'1')
skipCheer()
move(...solve(a,memo))
assert.equal(result,null)
assert.equal(el('replay').hidden,true)
load(first)
// The setting is stored.
el('cheer').onclick()
assert.equal(read('noCheer'),1)
el('cheer').onclick()
assert.equal(read('noCheer'),0)
// The size menu offers every collection and switches to its first open puzzle.
const items=menu()
assert.equal(items.length,collections.length)
assert.equal(items[0].getAttribute('aria-checked'),'true')
assert.equal(el('size-menu').hidden,false)
items[3].onclick()
assert.equal(el('size-menu').hidden,true)
assert.equal(index,collections[3].start)
assert.equal(a.length,36)
assert.match(el('size').innerHTML,/<b>6<\\/b>/)
el('next').onclick()
assert.equal(index,collections[3].start+1)
// Back on 3 × 3 the last puzzle played there returns, not the puzzle of another size.
menu()[0].onclick()
assert.equal(index,2)
menu()[3].onclick()
assert.equal(index,collections[3].start+1)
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
// Lab tab: one named section per group, numbered within each group.
const lab=collections.length-1,labStart=collections[lab].start
tabs()[lab].onclick()
assert.equal(cells().length,collections[lab].count)
assert.equal(cells()[20].textContent,1)
assert.deepEqual(el('level-list').children.filter(x=>x.children.length===1).map(h=>h.textContent),['Formen','Lücken','Kaskaden','Fallen','Anker','×2','×2 und ÷2','Einsen'])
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
assert.equal(el('label').textContent,'×2 1')
load(labStart+collections[lab].count-1)
assert.equal(el('label').textContent,'Einsen 20')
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
const six=collections[3].start
drills=[{index:six,cells:levels[six].slice()}]
updateDrills()
assert.equal(JSON.parse(storage.get('zt:drills'))[0].index,six)
// Solving 100 of the 120 puzzles of a stage opens the next, harder one; 3 × 3 has one stage.
assert.equal(visible(collections[0]),100)
load(0)
const four=collections[1]
assert.equal(stages(four),1)
assert.equal(visible(four),120)
// The first 100 of the older catalogue count, wherever leap and gap puzzles sit between them.
for(let i=four.start;i<four.start+99;i++)markSolved(i,1)
assert(firstOpen(four)>=1450)
load(four.start+99)
el('nerd-toggle').onclick()
let t=0;performance.now=()=>t
while(!finished){t+=1500;move(...solve(a,memo))}
assert.equal(stages(four),2)
assert.match(note.textContent,/^Neue Bestzeit: .*\\n🎉 Neu: Rätsel 121–240$/)
load(four.start+99)
while(!finished){t+=1500;move(...solve(a,memo))}
assert.match(note.textContent,/[^\\d]1,5 s.Zug$/)
load(four.ids[119])
el('next').onclick()
assert.equal(index,four.ids[120])
assert.equal(el('label').textContent,'Rätsel 121')
assert.deepEqual(a,levels[four.ids[120]])
el('prev').onclick()
assert.equal(index,four.ids[119])
el('label').onclick()
assert(tabs()[1].innerHTML.includes('100/240'))
assert.equal(cells().length,240)
assert.equal(cells()[120].textContent,121)
const open=four.ids.findIndex(i=>i>=1450)
assert.equal(el('level-next').textContent,'Nächstes offenes: Rätsel '+(open+1))
// Importing a saved game keeps the better result of both devices.
const merged=mergeSave({'zt:best3':'5000','zt:solved':'210','zt:feedback':'1','zt:drills':JSON.stringify([{index:1,cells:[1]}])},
 {'zt:best3':'4000','zt:best9':'7000','zt:solved':'0122','zt:feedback':'2','other':'x','zt:drills':JSON.stringify([{index:1,cells:[1]},{index:2,cells:[2]}])})
assert.deepEqual(merged,{'zt:best3':'4000','zt:best9':'7000','zt:solved':'2122','zt:feedback':'2','zt:drills':JSON.stringify([{index:1,cells:[1]},{index:2,cells:[2]}])})
// Difficulty dots: one per puzzle, next to the number and as a span per stage.
assert.equal(grades.length,levels.length)
assert(/^[1-5]+$/.test(grades))
load(collections[1].start)
assert.equal(el('label').dataset.dots,dots(gradeOf(collections[1].start)))
assert.match(el('label').getAttribute('aria-label'),/Schwierigkeit [1-5] von 5/)
shown=collections[1];renderLevels()
assert(el('level-list').children.some(c=>c.className==='grade-range'&&/^Schwierigkeit [●○]{5}/.test(c.textContent)))
console.log('Collections, progress, overview and nerd mode OK')
`)
