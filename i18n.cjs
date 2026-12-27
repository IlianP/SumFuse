const assert=require('node:assert/strict'),fs=require('node:fs'),LEVELS=require('./levels.json')
const store=new Map([['zt:best0','1500']]),nodes={}
const navigator={languages:['fr-FR','en-GB','de-DE'],maxTouchPoints:3,vibrate(){}}
function element(){
 return {children:[],dataset:{},attrs:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(key,val){this.attrs[key]=val},removeAttribute(){},closest(){return this},setPointerCapture(){},replaceChildren(){this.children=[]},append(b){this.children.push(b)},querySelector:el,showModal(){this.open=true},close(){this.open=false}}
}
function el(id){return nodes[id]??=element()}
const localized=Object.assign(element(),{dataset:{i18n:'settings'}})
const document={getElementById:el,documentElement:{},querySelectorAll:s=>s==='[data-i18n]'?[localized]:[],createElement:element,elementFromPoint:x=>el('board').children[x]},window={},location={hash:''},setInterval=()=>{}
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,String(v))}
eval(fs.readFileSync('i18n.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').replace('/*PATH*/[]',fs.readFileSync('path.json','utf8').trim())+'\n'+fs.readFileSync('app.js','utf8')+`
// The checks below play this 3 × 3 board; the catalogue is regenerated, so place it.
levels[0]=[64,2,2,32,4,2,16,4,2];load(0,null,collections[0])
assert.equal(languageFor('auto',['fr-FR','de-DE']),'de')
assert.equal(languageFor('auto',['fr-FR']),'en')
assert.equal(languageFor('en',['de-DE']),'en')
assert.equal(language,'en')
assert.equal(localized.textContent,'Settings')
assert.equal(document.title,'SumFuse · Number puzzle')
assert.equal(ui('repository'),'Source code on GitHub')
assert.equal(el('best').textContent,'00:01.5')
el('settings-open').onclick()
assert(el('settings').open)
el('quick').onclick()
assert.equal(quick,false)
el('quick').onclick()
el('settings-done').onclick()
assert(!el('settings').open)
tap(1)
assert.equal(el('cause').textContent,'Dead end')
el('feedback').value='2';el('feedback').onchange()
assert.equal(el('cause').textContent,'Wrong direction')
const cells=a.slice(),timer=start
el('language').value='de'
el('language').onchange()
assert.equal(language,'de')
assert.equal(store.get('zt:language'),'de')
assert.equal(localized.textContent,'Einstellungen')
assert.equal(document.title,'SumFuse · Zahlenrätsel')
assert.equal(ui('repository'),'Quellcode auf GitHub')
assert.equal(el('cause').textContent,'Falsche Richtung')
assert.deepEqual(a,cells)
assert.equal(start,timer)
assert.equal(el('best').textContent,'00:01,5')
navigator.languages=['en-US']
window.onlanguagechange()
assert.equal(language,'de')
el('language').value='auto';el('language').onchange()
assert.equal(language,'en')
assert.equal(el('cause').textContent,'Wrong direction')
el('alarm').onclick()
el('hint').onclick()
assert.match(note.textContent,/Hint/)
while(!finished)move(...solve(a,memo))
assert.match(note.textContent,/^Solved with a hint: 00:.*\\n8 moves$/)
skipCheer()
assert.equal(index,1)
assert.match(note.textContent,/^Solved with a hint/)
navigator.languages=['de-DE'];window.onlanguagechange()
assert.equal(language,'de')
assert.match(note.textContent,/^Gelöst mit Tipp: 00:.*\\n8 Züge$/)
console.log('Language switching, settings and stored records OK')
`)
