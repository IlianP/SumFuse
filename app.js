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
 if(Array.isArray(stored))drills=stored.filter(d=>Number.isInteger(d?.index)&&Array.isArray(d.cells)&&levels[d.index]?.length===d.cells.length&&d.cells.every(v=>Number.isInteger(v)&&v>=0&&v<=levels[d.index].reduce((x,y)=>x+y,0))&&d.cells.filter(Boolean).length>1&&d.cells.reduce((x,y)=>x+y,0)===levels[d.index].reduce((x,y)=>x+y,0)&&solve(d.cells)).slice(0,30)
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
// Progress per catalogue index: 0 open, 1 solved with a hint, 2 solved alone.
// A stored best time always counts as solved alone.
let progress=''
try{progress=localStorage.getItem('zt:solved')||''}catch{}
function solvedState(i){return read('best'+i)?2:Number(progress[i])||0}
function markSolved(i,state){
 if(solvedState(i)>=state)return
 progress=progress.padEnd(levels.length,'0')
 progress=progress.slice(0,i)+state+progress.slice(i+1)
 try{localStorage.setItem('zt:solved',progress)}catch{}
}
let nerd=!!read('nerd')
function setNerd(value){
 nerd=value
 $('nerd-toggle').setAttribute('aria-pressed',nerd)
 $('nerd-toggle').setAttribute('aria-checked',nerd)
}
setNerd(nerd)
$('nerd-toggle').onclick=()=>{
 setNerd(!nerd)
 save('nerd',nerd?1:0)
 if(a)showNerd()
}
function seconds(ms){return (ms/1000).toFixed(1).replace('.',tr(',','.'))}
// Optional figures above the board: legal moves, how many keep the puzzle
// solvable, and the average time per action.
function showNerd(){
 const box=$('nerd')
 if(!nerd||lesson!==null||review){box.textContent='';return}
 const moves=finished?[]:legalMoves(a)
 const safe=deadAt>=0?0:moves.filter(m=>solve(merge(a,...m),memo)).length
 // The clock starts with the first action, so pace covers the gaps between actions.
 const pace=historyList.length>1&&elapsed?seconds(elapsed/(historyList.length-1)):''
 const parts=finished?[]:[tr(moves.length+' möglich',moves.length+' possible'),tr(safe+' lösbar',safe+' solvable')]
 if(pace)parts.push(tr(pace+' s/Zug',pace+' s/move'))
 box.textContent=parts.join(' · ')
 box.title=tr('Mögliche Züge · davon lösbar · Zeit pro Zug','Possible moves · of which solvable · time per move')
}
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
function offset(i,d){
 const c=collectionOf(i)
 return c.start+((i-c.start+d)%c.count+c.count)%c.count
}
function levelName(i){
 const c=collectionOf(i)
 let k=i-c.start
 for(const [group,count] of c.groups||[]){
  if(k<count)return ui(group)+' '+(k+1)
  k-=count
 }
 return tr('Rätsel ','Puzzle ')+(k+1)
}
function sizeName(c){return c.groups?ui('lab'):c.size+' × '+c.size}
function gridIcon(c){
 if(c.groups)return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 5h10M17 5v11L8 32a3 3 0 0 0 3 4h18a3 3 0 0 0 3-4l-9-16V5M12 26h16"/></svg>'
 let lines=''
 for(let k=1;k<c.size;k++){
  const x=(3+34*k/c.size).toFixed(1)
  lines+='M'+x+' 3V37M3 '+x+'H37'
 }
 return '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="3" width="34" height="34" rx="7"/><path class="grid-lines" d="'+lines+'"/></svg><b>'+c.size+'</b>'
}
function load(i){
 clearTimeout(lessonTimer)
 index=first=i
 if(!review&&lesson===null){
  save('index',i)
  save('last'+collectionOf(i).id,i+1)
 }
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
 const c=collectionOf(i)
 $('label').textContent=levelName(i)
 $('label').setAttribute('aria-label',levelName(i)+tr(' · alle Rätsel anzeigen',' · show all puzzles'))
 $('size').innerHTML=gridIcon(c)
 $('size').setAttribute('aria-label',ui('boardSize')+': '+sizeName(c))
 $('size').title=ui('boardSize')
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
 modal.opened=performance.now()
 modal.showModal()
}
// The tap that finishes a puzzle can be followed by a click on whatever
// button now lies under the finger. Only clicks from a new touch count.
let lastDown=0
if(typeof document.addEventListener==='function')document.addEventListener('pointerdown',()=>{lastDown=performance.now()},true)
if(typeof modal.addEventListener==='function')modal.addEventListener('click',e=>{
 if(e.detail&&lastDown<modal.opened){e.stopPropagation();e.preventDefault()}
},true)
const gestures=new WeakMap()
function draw(last=[]){
 clearPointers()
 const steps=required-a.filter(Boolean).length+1
 const fraction=steps/required
 $('fill').style.width=100*(lesson!==null?(lesson+(finished?1:0))/lessons.length:fraction)+'%'
 $('round').textContent=tr(steps+' / '+required+' Züge',steps+' / '+required+' moves')
 if(lesson!==null)$('round').textContent=tr('Schritt ','Step ')+(lesson+1)+' / '+lessons.length
 if(review){
  const c=collectionOf(index)
  $('round').textContent=(c.groups?'':sizeName(c)+' · ')+levelName(index)
 }
 board.replaceChildren()
 // Cells that are empty in the original puzzle are not part of the board.
 const shape=lesson===null?levels[index]:null
 note.dataset.explain='no'
 a.forEach((v,i)=>{
  const b=document.createElement('button')
  b.dataset.v=v
  b.dataset.i=i
  b.className='tile'+(last.includes(i)?' pop':'')+(shape&&!shape[i]?' void':'')
  b.disabled=!v||finished
  b.textContent=v||''
  b.setAttribute('aria-label',(v||tr('Leer','Empty'))+tr(', Zeile ',', row ')+(1+Math.floor(i/Math.sqrt(a.length)))+tr(', Spalte ',', column ')+(1+i%Math.sqrt(a.length)))
  b.onclick=e=>{if(e.detail===0)tap(i)}
  board.append(b)
 })
 $('undo').disabled=!historyList.length||finished
 $('hint').disabled=finished
 showNerd()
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
  markSolved(first,assisted?1:2)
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
 // Learn mode also says why this move and not another one.
 if(feedback===2){
  note.textContent+='\n'+explainHint(a,m,memo)
  note.dataset.explain='yes'
 }
}
$('reset').onclick=()=>load(first)
$('again').onclick=()=>{modal.close();load(first)}
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
// Switching collections returns to the puzzle last played there, or else
// to the first one not solved yet.
function firstOpen(c){
 for(let i=c.start;i<c.start+c.count;i++)if(!solvedState(i))return i
 return -1
}
function openCollection(c){
 if(collectionOf(first)===c)return
 const last=read('last'+c.id)-1
 load(last>=c.start&&last<c.start+c.count?last:Math.max(firstOpen(c),c.start))
}
const sizeMenu=$('size-menu')
function closeSizes(){
 sizeMenu.hidden=true
 $('size').setAttribute('aria-expanded',false)
}
closeSizes()
$('size').onclick=()=>{
 if(!sizeMenu.hidden)return closeSizes()
 cancelPointers()
 const current=collectionOf(first)
 sizeMenu.replaceChildren()
 for(const c of collections){
  const b=document.createElement('button')
  b.setAttribute('role','menuitemradio')
  b.setAttribute('aria-checked',c===current)
  b.setAttribute('aria-label',sizeName(c))
  b.title=sizeName(c)
  b.innerHTML=gridIcon(c)
  b.onclick=()=>{closeSizes();openCollection(c)}
  sizeMenu.append(b)
 }
 sizeMenu.hidden=false
 $('size').setAttribute('aria-expanded',true)
}
if(typeof document.addEventListener==='function'){
 document.addEventListener('pointerdown',e=>{if(!sizeMenu.hidden&&!e.target.closest('#size-picker'))closeSizes()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sizeMenu.hidden){closeSizes();$('size').focus()}})
}
// Overview of every puzzle in a collection, coloured by progress.
const overview=$('levels')
let shown
function cell(i){
 const b=document.createElement('button'),state=solvedState(i),best=read('best'+i)
 b.textContent=i-shown.start+1-groupStart(i)
 b.dataset.state=state
 if(i===first)b.setAttribute('aria-current',true)
 b.setAttribute('aria-label',levelName(i)+' · '+ui(['legendOpen','legendHint','legendSolved'][state])+(best?' · '+fmt(best):''))
 b.title=b.getAttribute('aria-label')
 b.onclick=()=>{overview.close();if(i!==first)load(i)}
 return b
}
function groupStart(i){
 let k=i-shown.start,offset=0
 for(const [,count] of shown.groups||[]){
  if(k<count)break
  k-=count
  offset+=count
 }
 return offset
}
function renderLevels(){
 const tabs=$('level-tabs'),list=$('level-list')
 tabs.replaceChildren()
 for(const c of collections){
  const b=document.createElement('button'),done=countSolved(c.start,c.count)
  b.className='level-tab'
  b.setAttribute('role','tab')
  b.setAttribute('aria-selected',c===shown)
  b.setAttribute('aria-label',sizeName(c)+' · '+done+' / '+c.count)
  b.innerHTML='<span>'+gridIcon(c)+'</span><small>'+done+'/'+c.count+'</small>'
  b.onclick=()=>{shown=c;renderLevels()}
  tabs.append(b)
 }
 const done=countSolved(shown.start,shown.count)
 let hinted=0,sum=0,timed=0
 for(let i=shown.start;i<shown.start+shown.count;i++){
  if(solvedState(i)===1)hinted++
  const best=read('best'+i)
  if(best){sum+=best;timed++}
 }
 $('level-summary').textContent=tr(done+' von '+shown.count+' gelöst',done+' of '+shown.count+' solved')+(hinted?tr(' · '+hinted+' mit Tipp',' · '+hinted+' with hint'):'')+(timed?tr(' · Ø Bestzeit ',' · avg. best ')+fmt(sum/timed):'')
 list.replaceChildren()
 if(shown.groups){
  const intro=document.createElement('p')
  intro.className='lab-intro'
  intro.textContent=ui('labIntro')
  list.append(intro)
 }
 let at=shown.start
 for(const [group,count] of shown.groups||[[null,shown.count]]){
  if(group){
   const h=document.createElement('h3'),small=document.createElement('small'),p=document.createElement('p')
   h.textContent=ui(group)
   small.textContent=countSolved(at,count)+'/'+count
   h.append(small)
   p.textContent=ui(group+'Note')
   list.append(h,p)
  }
  const grid=document.createElement('div')
  grid.className='level-grid'
  for(let i=at;i<at+count;i++)grid.append(cell(i))
  list.append(grid)
  at+=count
 }
 const next=firstOpen(shown),button=$('level-next')
 button.hidden=next<0
 button.textContent=tr('Nächstes offenes: ','Next open: ')+(next<0?'':levelName(next))
 button.onclick=()=>{overview.close();if(next!==first)load(next)}
}
function countSolved(from,count){
 let done=0
 for(let i=from;i<from+count;i++)if(solvedState(i))done++
 return done
}
$('label').onclick=()=>{
 cancelPointers()
 closeSizes()
 shown=collectionOf(first)
 renderLevels()
 overview.showModal()
}
$('levels-close').onclick=()=>overview.close()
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
