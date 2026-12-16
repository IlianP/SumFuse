const $=id=>document.getElementById(id)
const board=$('board'),modal=$('modal'),note=$('note')
const read=k=>{try{return Number(localStorage.getItem('zt:'+k))||0}catch{return 0}}
const save=(k,v)=>{try{localStorage.setItem('zt:'+k,v)}catch{}}
let index,a,historyList,selected,start,elapsed,assisted,finished,record
const pulses={move:14,invalid:[26,45,26],blocked:85,win:[20,40,20,40,55]}
const motor=typeof navigator!=='undefined'&&navigator.maxTouchPoints>0&&typeof navigator.vibrate==='function'
let vibration=motor&&!read('muteVibration')
function pulse(kind){
 if(!vibration)return
 try{navigator.vibrate(pulses[kind])}catch{}
}
{
 const button=$('vibrate')
 button.disabled=!motor
 if(!motor)$('vibrate-description').dataset.i18n='vibrationUnavailable'
 function updateVibration(){
  button.setAttribute('aria-pressed',vibration)
  button.setAttribute('aria-checked',vibration)
 }
 updateVibration()
 button.onclick=()=>{
  vibration=!vibration
  save('muteVibration',vibration?0:1)
  updateVibration()
  if(vibration)pulse('move')
  else try{navigator.vibrate(0)}catch{}
 }
}
function fmt(ms){
 return [Math.floor(ms/60000),Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+tr(',','.')+Math.floor(ms%1000/100)
}
function tick(){
 if(start!==null)elapsed=performance.now()-start
 $('time').textContent=fmt(elapsed)
}
setInterval(()=>{if(start!==null)tick()},50)
let first=0,recordKey,memo
// Keep the solvable position immediately before the first irreversible mistake.
let drills=[],review=null,paused=null,deadAt=-1,required=0
// Guided first-run lessons on small boards; null outside the tutorial.
let lesson=null,lessonTimer
try{
 const stored=JSON.parse(localStorage.getItem('zt:drills')||'[]')
 if(Array.isArray(stored))drills=stored.filter(d=>Number.isInteger(d?.index)&&Array.isArray(d.cells)&&levels[d.index]?.length===d.cells.length&&d.cells.every(v=>Number.isInteger(v)&&v>=0&&v<=512)&&d.cells.filter(Boolean).length>1&&d.cells.reduce((x,y)=>x+y,0)===levels[d.index].reduce((x,y)=>x+y,0)&&solve(d.cells)).slice(0,30)
}catch{}
let feedback=1
try{const f=localStorage.getItem('zt:feedback');if(['0','1','2'].includes(f))feedback=Number(f)}catch{}
$('feedback').value=String(feedback)
$('feedback').onchange=()=>{
 feedback=Number($('feedback').value)
 save('feedback',feedback)
 selected=-1
 draw()
}
$('alarm').onclick=()=>$('undo').onclick()
function showDrillCount(){
 const countVisible=feedback!==0||finished||start===null
 $('practice').textContent=lesson!==null?tr('Tutorial beenden','End tutorial'):review?tr('Zurück zum Spiel','Back to game'):countVisible&&drills.length?tr('Fehlertraining · '+drills.length,'Mistake practice · '+drills.length):tr('Fehlertraining','Mistake practice')
 $('practice').dataset.active=lesson!==null||review||(countVisible&&drills.length)?'yes':'no'
}
function updateDrills(){
 showDrillCount()
 try{localStorage.setItem('zt:drills',JSON.stringify(drills))}catch{}
}
function pauseGame(){
 if(!paused)paused={index,a,historyList,start,elapsed,assisted,finished,record,first,recordKey,deadAt,required,memo}
}
function beginReview(d){
 pauseGame()
 review=d
 load(d.index)
}
function resumeGame(){
 if(!paused)return
 const p=paused
 review=paused=null
 ;({index,a,historyList,start,elapsed,assisted,finished,record,first,recordKey,deadAt,required,memo}=p)
 selected=-1
 renderBoard()
}
$('practice').onclick=()=>{
 if(lesson!==null)return endLesson()
 if(review)return resumeGame()
 if(!drills.length)return dialog(tr('Fehlertraining','Mistake practice'),tr('Sobald ein Zug die Lösung unmöglich macht, merkt sich das Spiel die Stellung davor. Hier kannst du sie erneut lösen. Bis zu 30 Stellungen bleiben in diesem Browser gespeichert.','When a move makes the puzzle unsolvable, the previous position is saved. You can try it again here. Up to 30 positions are stored in this browser.'))
 if(start!==null){
  dialog(tr('Training starten?','Start practice?'),tr('Deine aktuelle Partie bleibt erhalten. Die Uhr läuft während des Trainings weiter.','Your current game is preserved. The timer keeps running during practice.'))
  const ok=modal.querySelector('.primary')
  ok.textContent=tr('Training starten','Start practice')
  ok.onclick=()=>{modal.close();beginReview(drills[0])}
  $('again').style.display='flex'
  $('again').hidden=false
  $('again').textContent=tr('Weiterspielen','Keep playing')
  $('again').onclick=()=>modal.close()
 }else beginReview(drills[0])
}
function offset(i,d){return i-i%100+(i%100+100+d)%100}
function load(i){
 clearTimeout(lessonTimer)
 index=first=i
 if(!review&&lesson===null)save('index',i)
 start=null
 elapsed=0
 assisted=false
 memo=new Map()
 a=(lesson!==null?lessons[lesson].cells:review?review.cells:levels[i]).slice()
 required=a.filter(Boolean).length-1
 deadAt=-1
 historyList=[]
 selected=-1
 finished=false
 recordKey='best'+first
 record=read(recordKey)
 renderBoard()
}
function renderBoard(){
 const i=index
 $('game').dataset.review=review||lesson!==null?'yes':'no'
 $('game').dataset.lesson=lesson!==null?'yes':'no'
 $('modes').dataset.training=ui(lesson!==null?'tutorial':'training')
 updateDrills()
 $('reset').title=tr('Rätsel neu starten','Restart puzzle')

 $('bestLabel').textContent=review?tr('Offen','Remaining'):tr('Bestzeit','Best time')
 $('best').textContent=review?drills.length:record?fmt(record):'–'
 $('goal').textContent=a.reduce((s,v)=>s+v)
 $('label').textContent=tr('Rätsel '+(i%100+1),'Puzzle '+(i%100+1))
 $('three').setAttribute('aria-pressed',i<100)
 $('four').setAttribute('aria-pressed',i>=100&&i<200)
 $('five').setAttribute('aria-pressed',i>=200)
 board.style.setProperty('--n',Math.sqrt(a.length))
 tick()
 draw()
}
function step(d){load(offset(first,d))}
function dialog(title,body,win=false){
 modal.querySelector('h2').textContent=title
 modal.querySelector('p').textContent=body
 const ok=modal.querySelector('.primary')
 $('again').onclick=()=>{modal.close();load(first)}
 $('again').textContent=tr('Erneut spielen','Play again')
 ok.textContent=win?tr('Nächstes Rätsel','Next puzzle'):ui('letsGo')
 ok.onclick=()=>{modal.close();if(win)step(1)}
 $('again').hidden=!win
 $('again').style.display=win?'flex':'none'
 modal.showModal()
}
const gestures=new WeakMap()
function draw(last=[]){
 clearPointers()
 const steps=required-a.filter(Boolean).length+1
 const fraction=steps/required
 $('fill').style.width=100*(lesson!==null?(lesson+(finished?1:0))/lessons.length:fraction)+'%'
 $('round').textContent=tr(steps+' / '+required+' Züge',steps+' / '+required+' moves')
 if(lesson!==null)$('round').textContent=tr('Schritt ','Step ')+(lesson+1)+' / '+lessons.length
 if(review)$('round').textContent=Math.sqrt(a.length)+' × '+Math.sqrt(a.length)+tr(' · Rätsel '+(index%100+1),' · Puzzle '+(index%100+1))
 board.replaceChildren()
 a.forEach((v,i)=>{
  const b=document.createElement('button')
  b.dataset.v=v
  b.dataset.i=i
  b.className='tile'+(last.includes(i)?' pop':'')
  b.disabled=!v||finished
  b.textContent=v||''
  b.setAttribute('aria-label',(v||tr('Leer','Empty'))+tr(', Zeile ',', row ')+(1+Math.floor(i/Math.sqrt(a.length)))+tr(', Spalte ',', column ')+(1+i%Math.sqrt(a.length)))
  b.onclick=e=>{if(e.detail===0)tap(i)}
  board.append(b)
 })
 $('undo').disabled=!historyList.length||finished
 $('hint').disabled=finished
 const stuck=feedback!==0&&deadAt>=0
 $('game').dataset.alert=stuck?'yes':'no'
 $('cause').textContent=''
 $('repair').textContent=''
 showDrillCount()
 note.dataset.stuck=$('undo').dataset.stuck=stuck?'yes':'no'
 const back=historyList.length-deadAt
 if(stuck){
  $('cause').textContent=tr('Sackgasse','Dead end')
  $('repair').textContent=tr('↶ Zurück','↶ Undo')+(back>1?' ('+back+')':'')
  note.textContent=tr('Tippe auf die Warnung, um zur letzten lösbaren Stellung zurückzukehren.','Tap the warning to return to the last solvable position.')
  if(feedback===2){
   const before=historyList[deadAt],after=historyList[deadAt+1]||a
   const actions=gestures.get(before)
   const issue=actions.length===2?explainDouble(before,after,actions,memo):diagnose(before,after,memo)
   $('cause').textContent=issue.title
   if(back===1){
    for(const [from,to] of actions){
     const src=board.children[from],dst=board.children[to]
     src.dataset.arrow=({1:'→','-1':'←'})[to-from]||(to>from?'↓':'↑')
     src.classList.toggle('source',true)
     dst.classList.toggle('destination',true)
    }
    for(const k of issue.marked)board.children[k].classList.toggle('marked',true)
    note.textContent=issue.text+(issue.reverse&&issue.kind!=='direction'?tr(' Andersherum bleibt das Rätsel lösbar.',' The reverse move keeps the puzzle solvable.'):'')
   }else{
    const position=k=>tr('Z'+(1+Math.floor(k/Math.sqrt(a.length)))+' / S'+(1+k%Math.sqrt(a.length)),'R'+(1+Math.floor(k/Math.sqrt(a.length)))+' / C'+(1+k%Math.sqrt(a.length)))
    note.textContent=tr('Aktion ','Action ')+(deadAt+1)+' · '+actions.map(([u,v])=>position(u)+' → '+position(v)).join(', ')+'. '+tr(issue.text.replace('am Pfeil','am Startfeld').replaceAll('markierten','damaligen').replaceAll('markierte','damalige'),issue.text.replace('at the arrow','at the source tile').replaceAll('highlighted','previously affected'))
   }
  }
  return
 }
 if(lesson!==null){
  const l=lessons[lesson]
  note.textContent=finished?l.done():l.text()
  return
 }
 if(review){
  note.textContent=finished?tr('Training beendet.','Practice complete.'):assisted?tr('Mit Tipp · Stellung bleibt zum Üben gespeichert.','Hint used · position stays in practice.'):tr('Löse die Stellung ohne Tipp, um sie abzuschließen.','Solve without a hint to complete this position.')
  return
 }
 note.textContent=finished?tr('Gelöst! Weiter mit dem Pfeil oben.','Solved! Use the arrow above to continue.'):assisted?tr('Übungsrunde · ohne Bestzeit','Practice run · no best time'):historyList.length?tr('Noch '+(a.filter(Boolean).length-1)+' Züge bis zum Ziel.','Moves remaining: '+(a.filter(Boolean).length-1)+'.'):index===200?tr('Zwei Finger · Tippe unten die äußeren der vier 4er gleichzeitig an.','Two fingers · tap the outer two of the four 4s at the bottom together.'):quick?tr('Ein Ziel? Einmal tippen. Bei mehreren das Ziel wählen.','One destination? Tap once. If several are possible, choose one.'):tr('Ziehe gleiche Nachbarn aufeinander oder tippe sie an.','Drag matching neighbors together or tap them.')
}
function select(i,target){
 selected=i
 Array.from(board.children).forEach((b,j)=>{
  b.classList.toggle('chosen',i===j)
  b.classList.toggle('target',target===undefined?pair(a,i,j):target===j)
 })
}
function move(i,j){
 if(!pair(a,i,j)||finished)return
 commit(merge(a,i,j),[[i,j]])
}
function commit(next,moves){
 if(start===null)start=performance.now()
 const destinations=moves.map(m=>m[1])
 const j=destinations[0]
 gestures.set(a,moves)
 historyList.push(a)
 a=next
 selected=-1
 finished=a.filter(Boolean).length===1
 const newlyBlocked=!finished&&deadAt<0&&!solve(a,memo)
 pulse(finished?'win':newlyBlocked&&feedback?'blocked':'move')
 if(newlyBlocked){
  deadAt=historyList.length-1
  if(!review&&lesson===null){
   const cells=historyList[deadAt]
   drills=[{index,cells},...drills.filter(d=>d.cells.join()!==cells.join())].slice(0,30)
   updateDrills()
  }
 }
 if(finished){
  if(lesson!==null){
   start=null
   draw(destinations)
   const step=lesson
   lessonTimer=setTimeout(()=>{if(lesson===step)nextLesson()},1400)
   return
  }
  if(review){
   tick()
   start=null
   if(!assisted)drills=drills.filter(d=>d!==review)
   updateDrills()
   draw(destinations)
   dialog(assisted?tr('Mit Tipp gelöst','Solved with a hint'):tr('Stellung gemeistert','Position mastered'),assisted?tr('Versuche dieselbe Stellung noch einmal ohne Hilfe.','Try the same position again without help.'):drills.length?tr('Noch offen · '+drills.length,'Remaining · '+drills.length):tr('Du hast alle gespeicherten Stellungen gelöst.','You have solved all saved positions.'),true)
   const ok=modal.querySelector('.primary')
   ok.textContent=assisted?tr('Ohne Tipp wiederholen','Retry without a hint'):drills.length?tr('Nächste Stellung','Next position'):tr('Zurück zum Spiel','Back to game')
   ok.onclick=()=>{modal.close();if(assisted)load(index);else if(drills.length)beginReview(drills[0]);else resumeGame()}
   $('again').textContent=tr('Zurück zum Spiel','Back to game')
   $('again').style.display=assisted||drills.length?'flex':'none'
   $('again').onclick=()=>{modal.close();resumeGame()}
   return
  }
  tick()
  start=null
  const better=!assisted&&(!record||elapsed<record)
  if(better){record=elapsed;save(recordKey,elapsed);$('best').textContent=fmt(elapsed)}
  dialog(better?tr('Neue Bestzeit!','New best time!'):tr('Geschafft!','Solved!'),a[j]+tr(' in ',' in ')+fmt(elapsed)+tr(' · '+required+' Züge.',' · '+required+' moves.')+(assisted?tr(' Übungsrunde mit Tipp, ohne Bestzeit.',' Practice run with a hint, no best time.'):''),true)
 }
 draw(destinations)
}
let quick=!read('manual')
function setQuick(value){
 quick=value
 $('quick').setAttribute('aria-pressed',quick)
 $('quick').setAttribute('aria-checked',quick)
}
setQuick(quick)
$('quick').onclick=()=>{
 setQuick(!quick)
 save('manual',quick?0:1)
 select(-1)
 if(deadAt>=0&&feedback)return
 note.textContent=quick?tr('Ein Ziel? Einmal tippen genügt.','One destination? Tap once.'):tr('Quelle und Ziel einzeln antippen oder ziehen.','Tap source and target or drag the tile.')
}
function tap(i){
 if(!a[i]||finished)return
 if(pair(a,selected,i))return move(selected,i)
 if(quick){
  const targets=neighbors[a.length][i].filter(j=>pair(a,i,j))
  if(targets.length===1)return move(i,targets[0])
  if(!targets.length){pulse('invalid');return select(-1)}
 }
 if(!quick&&selected!==i&&(selected!==-1||!neighbors[a.length][i].some(j=>pair(a,i,j))))pulse('invalid')
 select(selected===i?-1:i)
}
const fingers=new Map()
function clearPointers(){
 for(const p of fingers.values())p.b.removeAttribute('style')
 fingers.clear()
}
function cancelPointers(){
 clearPointers()
 select(-1)
}
board.onpointerdown=e=>{
 const b=e.target.closest('.tile')
 if(!b||b.disabled||e.button!==0||finished)return
 const first=fingers.values().next().value
 if(first&&(first.done||first.type!=='touch'||e.pointerType!=='touch'||fingers.size>=2||e.timeStamp-first.time>180)){
  cancelPointers()
  return
 }
 board.setPointerCapture(e.pointerId)
 const p={id:e.pointerId,x:e.clientX,y:e.clientY,b,i:+b.dataset.i,type:e.pointerType,time:e.timeStamp}
 fingers.set(p.id,p)
 if(first){
  select(-1)
  for(const finger of fingers.values())finger.b.classList.toggle('chosen',true)
  if(!first.moved){
   const preview=doubleMove(a,first,p)
   if(preview.moves)for(const [,j] of preview.moves)board.children[j].classList.toggle('target',true)
  }
 }
}
board.onpointermove=e=>{
 const d=fingers.get(e.pointerId)
 if(!d||d.done)return
 const x=e.clientX-d.x,y=e.clientY-d.y
 if(!d.moved&&Math.hypot(x,y)<(d.type==='touch'?12:7))return
 d.moved=true
 if(fingers.size===1)select(d.i)
 else for(const b of board.children)b.classList.toggle('target',false)
 d.b.style.cssText='z-index:2;pointer-events:none;animation:none;transform:translate('+x+'px,'+y+'px) scale(1.03);box-shadow:0 6px 18px #1235'
}
board.onpointercancel=e=>{if(fingers.has(e.pointerId))cancelPointers()}
board.onlostpointercapture=e=>{
 const p=fingers.get(e.pointerId)
 if(p&&!p.done)cancelPointers()
}
board.onpointerup=e=>{
 const p=fingers.get(e.pointerId)
 if(!p||p.done)return
 p.done=true
 p.b.removeAttribute('style')
 const j=Number(document.elementFromPoint(e.clientX,e.clientY)?.dataset.i)
 if(j!==p.i||p.moved)p.target=j
 const contacts=Array.from(fingers.values())
 if(contacts.some(x=>!x.done))return
 clearPointers()
 if(contacts.length===1){
  if(p.target===undefined)tap(p.i)
  else if(pair(a,p.i,j))move(p.i,j)
  else{
   if(j!==p.i)pulse('invalid')
   select(-1)
  }
  return
 }
 select(-1)
 const result=doubleMove(a,...contacts)
 if(result.error){
  pulse('invalid')
  if(deadAt<0||!feedback)note.textContent=result.error
  return
 }
 commit(result.next,result.moves)
}
window.onblur=cancelPointers
$('undo').onclick=()=>{
 if(!historyList.length||finished)return
 if(deadAt>=0&&feedback!==0)historyList.length=deadAt+1
 if(historyList.length-1<=deadAt)deadAt=-1
 a=historyList.pop()
 selected=-1
 draw()
}
$('hint').onclick=()=>{
 if(deadAt>=0){historyList.length=deadAt+1;$('undo').onclick();return}
 assisted=true
 const m=solve(a,memo)
 if(!m||m===true)return
 const [i,j]=m
 select(i,j)
 selected=-1
 note.textContent=tr('Tipp · ','Hint · ')+a[i]+' '+(j-i===1?tr('nach rechts →','right →'):i-j===1?tr('nach links ←','left ←'):j>i?tr('nach unten ↓','down ↓'):tr('nach oben ↑','up ↑'))
}
$('reset').onclick=()=>load(first)
$('again').onclick=()=>{modal.close();load(first)}
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
for(const [size,id] of ['three','four','five'].entries()){
 $(id).onclick=()=>{if(Math.floor(first/100)!==size)load(size*100+first%100)}
}
const rules=$('rules')
$('help').onclick=()=>{
 cancelPointers()
 rules.showModal()
}
$('rules-close').onclick=$('rules-done').onclick=()=>rules.close()
$('tutorial-start').onclick=()=>{
 rules.close()
 beginLesson()
}
// Three short lessons: merging, direction and choosing a destination.
const lessons=[
 {cells:[0,0,0,0,2,2,0,0,0],
  text:()=>quick?tr('Gleiche Nachbarn verschmelzen. Tippe eine 2 an.','Equal neighbors merge. Tap a 2.'):tr('Gleiche Nachbarn verschmelzen. Tippe eine 2 und dann die andere an – oder ziehe sie aufeinander.','Equal neighbors merge. Tap one 2, then the other – or drag one onto the other.'),
  done:()=>tr('✓ Das Ziel verdoppelt sich, die Quelle wird leer.','✓ The destination doubles, the source becomes empty.')},
 {cells:[2,2,4,0,0,8,0,0,0],
  text:()=>tr('Schaffe eine einzige Kachel. Achtung: Die Richtung zählt!','Make a single tile. Careful: direction matters!'),
  done:()=>tr('✓ Eine Kachel – gelöst!','✓ One tile – solved!')},
 {cells:[0,0,0,2,2,0,2,2,0],
  text:()=>tr('Mehrere Partner? Tippe die Zahl und dann ihr Ziel an – oder ziehe sie hin.','Several partners? Tap the number, then its destination – or drag it there.'),
  done:()=>tr('✓ Perfekt!','✓ Perfect!')}
]
function beginLesson(step=0){
 clearTimeout(lessonTimer)
 if(lesson===null){
  pauseGame()
  if(paused.start!==null)paused.elapsed=performance.now()-paused.start
  review=null
  // Learn mode shows why a wrong direction blocks the board.
  feedback=2
 }
 lesson=step
 load(0)
}
function nextLesson(){
 if(lesson+1<lessons.length)return beginLesson(lesson+1)
 endLesson()
 dialog(tr('Bereit!','Ready!'),tr('Zurück nimmt Züge zurück, Tipp zeigt den nächsten Zug. Die Regeln findest du jederzeit unter ?.','Undo takes back moves, Hint shows the next one. The rules are always available under ?.'))
}
function endLesson(){
 if(lesson===null)return
 clearTimeout(lessonTimer)
 lesson=null
 feedback=Number($('feedback').value)
 // Exclude tutorial time from the paused puzzle's clock.
 if(paused?.start!=null)paused.start=performance.now()-paused.elapsed
 resumeGame()
}
function offerTutorial(){
 save('tutorial',1)
 dialog(tr('Willkommen bei SumFuse!','Welcome to SumFuse!'),tr('Lust auf ein kurzes Tutorial? Drei Mini-Rätsel, unter einer Minute.','Fancy a quick tutorial? Three mini puzzles, under a minute.'))
 const ok=modal.querySelector('.primary')
 ok.textContent=tr('Tutorial starten','Start tutorial')
 ok.onclick=()=>{modal.close();beginLesson()}
 $('again').hidden=false
 $('again').style.display='flex'
 $('again').textContent=tr('Überspringen','Skip')
 $('again').onclick=()=>modal.close()
}
function openGame(){
 endLesson()
 if(review)resumeGame()
 const hash=location.hash
 load(hash==='#5'?200:levels[read('index')]?read('index'):0)
 if(hash==='#5'||hash==='#sprint')try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function refreshLanguage(){
 language=languageFor(languagePreference,browserLanguages())
 translateStatic()
 if(a){selected=-1;renderBoard()}
}
$('language').value=languagePreference
$('language').onchange=()=>{
 languagePreference=$('language').value
 save('language',languagePreference)
 refreshLanguage()
}
window.onlanguagechange=()=>{if(languagePreference==='auto')refreshLanguage()}
$('settings-open').onclick=()=>{
 cancelPointers()
 $('settings').showModal()
}
$('settings-close').onclick=$('settings-done').onclick=()=>$('settings').close()
window.onhashchange=openGame
// Offer the tutorial once to new players; returning players already have a saved puzzle.
let newcomer=false
try{newcomer=localStorage.getItem('zt:tutorial')==null&&localStorage.getItem('zt:index')==null}catch{}
refreshLanguage()
openGame()
if(newcomer)offerTutorial()
