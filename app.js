const $=id=>document.getElementById(id)
const board=$('board'),modal=$('modal'),note=$('note')
const read=k=>{try{return Number(localStorage.getItem('zt:'+k))||0}catch{return 0}}
const save=(k,v)=>{try{localStorage.setItem('zt:'+k,v)}catch{}}
let index,a,historyList,selected,start,elapsed,assisted,finished,record
// What the arrows and the next puzzle follow: the levels, or a collection
// opened under free play.
let track=way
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
// Numbers next to +2 tiles need not be powers of two: they get a colour
// between those of the two powers around them.
if(document.head){
 const tones=['c3b4ff','92cbff','70dfce','b6eb94','ffe17a','ffb36b','ff8977','ffa8cb','f5e4bd','ffdc6f'],rules=[]
 for(const v of Array.from({length:511},(_,k)=>k+1)){
  const k=Math.floor(Math.log2(v)),share=v/2**k-1
  if(!share||!tones[k+1])continue
  const mixed=[0,2,4].map(p=>{const x=parseInt(tones[k].slice(p,p+2),16),y=parseInt(tones[k+1].slice(p,p+2),16);return Math.round(x+share*(y-x))})
  rules.push('[data-v="'+v+'"]{--color:rgb('+mixed+')}')
 }
 const sheet=document.createElement('style')
 sheet.textContent=rules.join('')
 document.head.append(sheet)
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
// Catalogue 3: 300 puzzles per size, sorted from easy to hard. Progress, best times and
// practice positions of an older catalogue point at other puzzles, so they go.
const CATALOGUE='3',outdated=key=>/^zt:(solved\d?|best\d+|last\w+|index|drills)$/.test(key)
try{
 if(localStorage.getItem('zt:catalogue')!==CATALOGUE){
  const keys=[]
  for(let k=0;k<localStorage.length;k++)keys.push(localStorage.key(k))
  for(const key of keys)if(outdated(key))localStorage.removeItem(key)
  localStorage.setItem('zt:catalogue',CATALOGUE)
 }
}catch{}
try{
 const stored=JSON.parse(localStorage.getItem('zt:drills')||'[]')
 if(Array.isArray(stored))drills=stored.filter(d=>Number.isInteger(d?.index)&&Array.isArray(d.cells)&&puzzle(d.index)?.length===d.cells.length&&(hasOps(puzzle(d.index))?d.cells.every(v=>Number.isInteger(v)&&(v>=0||v in OPS)):d.cells.every(v=>Number.isInteger(v)&&v>=0&&v<=puzzle(d.index).reduce((x,y)=>x+y,0))&&d.cells.reduce((x,y)=>x+y,0)===puzzle(d.index).reduce((x,y)=>x+y,0))&&d.cells.filter(Boolean).length>1&&solve(d.cells)).slice(0,30)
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
// Progress per catalogue index and turn: 0 open, 1 solved with a hint,
// 2 solved alone. A stored best time always counts as solved alone.
let progress=''
try{progress=localStorage.getItem('zt:solved')||''}catch{}
function solvedState(i){return read('best'+i)?2:Number(progress[i])||0}
function markSolved(i,state){
 if(solvedState(i)>=state)return
 const p=progress.padEnd(levels.length,'0')
 progress=p.slice(0,i)+state+p.slice(i+1)
 try{localStorage.setItem('zt:solved',progress)}catch{}
}
// A size shows its puzzles in stages, from easy to hard: the next stage opens
// once c.stage (100) puzzles of each previous one are solved. A stage holds
// ten more since the leap puzzles were mixed in, so whoever had opened a
// stage before keeps it.
function stages(c){
 if(!c.stage)return 1
 let t=1
 while(t<c.count/c.stage&&c.ids.slice((t-1)*c.layer,t*c.layer).filter(solvedState).length>=c.stage)t++
 return t
}
function visible(c){return c.stage?stages(c)*c.layer:c.ids.length}
function position(i,c=track){return c===way?way.ids.indexOf(i):collectionOf(i)===c?place[i]:-1}
function atPosition(c,p){return c.ids[p]}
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
 const total=visible(track)
 return atPosition(track,((position(i)+d)%total+total)%total)
}
// After a solved level comes the next open one: some may already be solved
// from free play. After the end the search goes on from level 1. Free play
// goes on one by one.
function following(i){
 if(track===way)for(let d=1;d<way.count;d++)if(!solvedState(offset(i,d)))return offset(i,d)
 return offset(i,1)
}
function levelName(i,c=track){
 let k=position(i,c)
 if(c===way&&k>=0)return ui('level')+' '+(k+1)
 if(k<0){c=collectionOf(i);k=place[i]}
 for(const [group,count] of c.shelves||[]){
  if(k<count)return ui(group)+' '+(k+1)
  k-=count
 }
 return sizeName(c)+' · '+(k+1)
}
// Difficulty dots 1–5 (grades.txt); 0 where the catalogue has none.
function gradeOf(i){return Number(grades[i])||0}
function dots(g){return '●'.repeat(g)+'○'.repeat(5-g)}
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
function load(i,won=null,c=track){
 clearTimeout(lessonTimer)
 stopCheer()
 result=won
 index=first=i
 track=c
 if(!review&&lesson===null){
  save('index',i)
  save('track',collections.indexOf(track)+1)
  save('last'+track.id,i+1)
 }
 start=null
 elapsed=0
 assisted=false
 memo=new Map()
 a=(lesson!==null?lessons[lesson].cells:review?review.cells:puzzle(i)).slice()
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
 $('goal').textContent=target(a,memo)
 const grade=lesson===null?gradeOf(i):0
 $('label').textContent=levelName(i)
 $('label').dataset.dots=grade?dots(grade):''
 $('label').setAttribute('aria-label',levelName(i)+(grade?tr(' · Schwierigkeit '+grade+' von 5',' · difficulty '+grade+' of 5'):'')+tr(' · alle Rätsel anzeigen',' · show all puzzles'))
 // The levels have a beginning and an end; collections go round in a circle.
 $('prev').disabled=track===way&&position(i)===0
 $('next').disabled=track===way&&position(i)===way.count-1
 board.style.setProperty('--n',Math.sqrt(a.length))
 tick()
 draw()
}
function step(d){load(offset(first,d))}
function dialog(title,body,choice=false){
 modal.querySelector('h2').textContent=title
 modal.querySelector('p').textContent=body
 const ok=modal.querySelector('.primary')
 ok.textContent=ui('letsGo')
 ok.onclick=()=>modal.close()
 $('again').hidden=!choice
 $('again').style.display=choice?'flex':'none'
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
// A solved puzzle leads straight into the next one: the last number grows,
// wobbles and bursts into the tiles the puzzle began with, then the next board
// drops in. The outcome stays in the note until the first move there.
let result=null,cheer=null,cheering=!read('noCheer'),swallow=false
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
const between=(low,high)=>low+Math.random()*(high-low)
function stopCheer(){
 if(!cheer)return
 const {layer,slots,running,timer}=cheer
 cheer=null
 clearTimeout(timer)
 for(const x of running)x.cancel()
 layer?.remove()
 slots?.remove()
}
// Any tap during the celebration goes straight to the next puzzle.
function skipCheer(){
 const next=cheer?.next
 stopCheer()
 next?.()
}
function celebrate(at,cells,next){
 const me=cheer={running:new Set(),next}
 if(!cheering||reduced()||typeof board.animate!=='function'){
  // Just long enough to see the last merge.
  me.timer=setTimeout(skipCheer,600)
  return
 }
 burst(me,at,cells).catch(e=>{if(cheer===me)skipCheer();console.error(e)})
}
// Resolves to false once the celebration was skipped or replaced.
function animate(me,node,frames,options){
 const x=node.animate(frames,{fill:'both',easing:'ease-out',...options})
 me.running.add(x)
 return x.finished.then(()=>cheer===me,()=>false)
}
async function burst(me,at,cells){
 const n=Math.sqrt(cells.length),field=board.getBoundingClientRect(),W=field.width
 const mid={x:field.left+W/2,y:field.top+field.height/2}
 // The pieces fly over the whole page, so they live outside the board.
 const layer=me.layer=document.createElement('div')
 layer.className='cheer'
 layer.setAttribute('aria-hidden',true)
 document.body.append(layer)
 const piece=(v,x,y,size)=>{
  const p=document.createElement('span')
  p.className='tile'+(v<0?' op':'')
  p.dataset.v=v
  p.textContent=label(v)
  p.style.cssText='left:'+(x-size/2)+'px;top:'+(y-size/2)+'px;width:'+size+'px;height:'+size+'px;font-size:'+size*(v>=1024?.29:v<0?.3:.37)+'px'
  layer.append(p)
  return p
 }
 const spots=Array.from(board.children,b=>{const r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,size:r.width}})
 const from=spots[at],tile=board.children[at],hero=piece(a[at],from.x,from.y,from.size)
 tile.dataset.v=0
 tile.textContent=''
 const centre='translate('+(mid.x-from.x)+'px,'+(mid.y-from.y)+'px)',big=W*.34/from.size,wild=between(.9,1.15)
 if(!await animate(me,hero,[{transform:'none'},{transform:centre+' scale('+big+')'}],{duration:170,easing:'cubic-bezier(.2,.9,.3,1.25)'}))return
 const wobble=[[1,1],[1.05,.95],[.94,1.06],[1.1,.9],[.88,1.12],[1.2,1.16]]
 if(!await animate(me,hero,wobble.map(([x,y])=>({transform:centre+' scale('+big*(1+(x-1)*wild)+','+big*(1+(y-1)*wild)+')'})),{duration:270,easing:'linear'}))return
 hero.remove()
 // Every burst is different: all around, a fountain or tipped to one side.
 const mood=Math.floor(between(0,3)),side=Math.random()<.5?-1:1,fall=W*3.1,seconds=.62,flights=[]
 cells.forEach((v,i)=>{
  if(!v)return
  const x=mid.x+(spots[i].x-mid.x)*.5,y=mid.y+(spots[i].y-mid.y)*.5,p=piece(v,x,y,spots[i].size*.8)
  const angle=Math.atan2(y-mid.y,x-mid.x)+between(-.35,.35),force=W*between(1.1,1.9),spin=between(-420,420)
  const vx=mood===1?between(-.7,.7)*W:Math.cos(angle)*force+(mood===2?side*W*.8:0)
  const vy=mood===1?-W*between(1.3,2):Math.sin(angle)*force-W*.55
  const frames=Array.from({length:9},(_,k)=>{const t=seconds*k/8;return {transform:'translate('+vx*t+'px,'+(vy*t+fall*t*t/2)+'px) rotate('+spin*t+'deg)',opacity:k<6?1:1-(k-5)/3}})
  flights.push(animate(me,p,frames,{duration:1000*seconds,easing:'linear'}))
 })
 if(!await animate(me,board,[{},{}],{duration:300}))return
 // The next board drops in while the last pieces are still in the air.
 cheer=null
 me.next()
 me.next=null
 cheer=me
 const slots=me.slots=document.createElement('div')
 slots.className='slots'
 for(const b of board.children){
  const s=document.createElement('i')
  s.className=b.className
  slots.append(s)
 }
 const tiles=Array.from(board.children)
 board.append(slots)
 const drops=tiles.map(b=>animate(me,b,[{transform:'translateY(-'+between(20,60)+'%) scale(.2)',opacity:0},{transform:'scale(1.07)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:300,delay:between(0,190)}))
 await Promise.all([...flights,...drops])
 if(cheer===me)stopCheer()
}
if(typeof document.addEventListener==='function'){
 document.addEventListener('pointerdown',e=>{
  swallow=!!cheer
  if(!cheer)return
  e.stopPropagation()
  skipCheer()
 },true)
 document.addEventListener('click',e=>{if(swallow&&e.detail){e.stopPropagation();e.preventDefault()}},true)
}
function dropResult(){
 result=null
 note.dataset.result='no'
 $('replay').hidden=true
}
$('replay').onclick=()=>{if(result)load(result.from)}
{
 const button=$('cheer')
 const show=()=>{
  button.disabled=reduced()
  $('cheer-description').textContent=ui(button.disabled?'cheerReduced':'cheerDescription')
  button.setAttribute('aria-pressed',cheering&&!button.disabled)
  button.setAttribute('aria-checked',cheering&&!button.disabled)
 }
 button.refresh=show
 button.onclick=()=>{
  cheering=!cheering
  save('noCheer',cheering?0:1)
  show()
 }
}
const gestures=new WeakMap()
function draw(last=[]){
 clearPointers()
 const steps=required-a.filter(Boolean).length+1
 const fraction=steps/required
 $('fill').style.width=100*(lesson!==null?(lesson+(finished?1:0))/lessons.length:fraction)+'%'
 $('round').textContent=tr(steps+' / '+required+' Züge',steps+' / '+required+' moves')
 if(lesson!==null)$('round').textContent=tr('Schritt ','Step ')+(lesson+1)+' / '+lessons.length
 if(review){
  $('round').textContent=levelName(index,way)
 }
 board.replaceChildren()
 // Cells that are empty in the original puzzle are not part of the board.
 const shape=lesson===null?puzzle(index):null
 note.dataset.explain='no'
 note.dataset.result=result?'yes':'no'
 $('replay').hidden=!result
 a.forEach((v,i)=>{
  const b=document.createElement('button')
  b.dataset.v=v
  b.dataset.i=i
  b.className='tile'+(last.includes(i)?' pop':'')+(shape&&!shape[i]?' void':'')+(v<0?' op':'')
  b.disabled=!v||finished
  b.textContent=v?label(v):''
  b.setAttribute('aria-label',(v?label(v):tr('Leer','Empty'))+tr(', Zeile ',', row ')+(1+Math.floor(i/Math.sqrt(a.length)))+tr(', Spalte ',', column ')+(1+i%Math.sqrt(a.length)))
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
 if(result){
  note.textContent=result.text()
  return
 }
 note.textContent=assisted?tr('Übungsrunde · ohne Bestzeit','Practice run · no best time'):historyList.length?tr('Noch '+(a.filter(Boolean).length-1)+' Züge bis zum Ziel.','Moves remaining: '+(a.filter(Boolean).length-1)+'.'):hasOps(a)?operatorNote():index===demo?tr('Zwei Finger · Tippe unten die äußeren der vier 4er gleichzeitig an.','Two fingers · tap the outer two of the four 4s at the bottom together.'):quick?tr('Ein Ziel? Einmal tippen. Bei mehreren das Ziel wählen.','One destination? Tap once. If several are possible, choose one.'):tr('Ziehe gleiche Nachbarn aufeinander oder tippe sie an.','Drag matching neighbors together or tap them.')
}
function operatorNote(){
 const kinds=[-2,-1,-3].filter(v=>a.includes(v)).map(label)
 return kinds.length>1?tr('Rechensteine '+kinds.join(' und ')+': mit einer Zahl verschmelzen, das Ergebnis landet im Zielfeld.','Operators '+kinds.join(' and ')+': merge with a number, the result lands on the destination.'):
  tr('Rechenstein '+kinds+': mit einer Zahl verschmelzen, das Ergebnis landet im Zielfeld.','Operator '+kinds+': merge with a number, the result lands on the destination.')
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
 result=null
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
  const c=track,layers=stages(c),unfinished=firstOpen(way)>=0
  markSolved(first,assisted?1:2)
  const better=!assisted&&(!record||elapsed<record)
  if(better){record=elapsed;save(recordKey,elapsed);$('best').textContent=fmt(elapsed)}
  const range=stages(c)>layers?layers*c.layer+1+'–'+(layers+1)*c.layer:'',moves=historyList.length,time=elapsed,hinted=assisted,old=record
  const pace=nerd&&moves>1?seconds(time/(moves-1)):''
  const complete=unfinished&&firstOpen(way)<0
  // A function, so the line follows a language switch.
  result={from:first,text:()=>(hinted?tr('Gelöst mit Tipp: ','Solved with a hint: '):better?tr('Neue Bestzeit: ','New best time: '):tr('Geschafft: ','Solved: '))+fmt(time)+'\n'+
   (complete?tr('🎉 Alle '+way.count+' Level gelöst!','🎉 All '+way.count+' levels solved!'):range?tr('🎉 Neu: Rätsel '+range,'🎉 New: puzzles '+range):
   (hinted||better?'':tr('Bestzeit ','Best ')+fmt(old)+' · ')+(pace?tr(pace+' s/Zug',pace+' s/move'):tr(moves+' Züge',moves+' moves')))}
  draw(destinations)
  const won=result,cells=historyList[0],next=following(first)
  celebrate(j,cells,()=>load(next,won))
  return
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
 dropResult()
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
 const double=doubleMove(a,...contacts)
 if(double.error){
  pulse('invalid')
  if(deadAt<0||!feedback){dropResult();note.textContent=double.error}
  return
 }
 commit(double.next,double.moves)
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
 dropResult()
 const m=solve(a,memo)
 if(!m||m===true)return
 const [i,j]=m
 select(i,j)
 selected=-1
 note.textContent=tr('Tipp · ','Hint · ')+label(a[i])+' '+(j-i===1?tr('nach rechts →','right →'):i-j===1?tr('nach links ←','left ←'):j>i?tr('nach unten ↓','down ↓'):tr('nach oben ↑','up ↑'))
 // Learn mode also says why this move and not another one.
 if(feedback===2){
  note.textContent+='\n'+explainHint(a,m,memo)
  note.dataset.explain='yes'
 }
}
// Tapping an explanation that covers the buttons puts it away.
note.onclick=()=>{if(note.dataset.explain==='yes')draw()}
$('reset').onclick=()=>load(first)
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
// Opening the levels or a collection returns to the puzzle last played there,
// or else to the first one not solved yet.
function firstOpen(c){
 for(let p=0;p<visible(c);p++)if(!solvedState(atPosition(c,p)))return atPosition(c,p)
 return -1
}
function openCollection(c){
 const last=read('last'+c.id)-1,at=position(last,c)
 load(at>=0&&at<visible(c)?last:firstOpen(c)<0?c.ids[0]:firstOpen(c),null,c)
}
// Overview of the levels, or of a collection under free play, coloured by progress.
const overview=$('levels')
let shown
function cell(i,number){
 const b=document.createElement('button'),state=solvedState(i),best=read('best'+i)
 b.textContent=number
 b.dataset.state=state
 if(i===first&&shown===track)b.setAttribute('aria-current',true)
 b.setAttribute('aria-label',levelName(i,shown)+' · '+ui(['legendOpen','legendHint','legendSolved'][state])+(best?' · '+fmt(best):''))
 b.title=b.getAttribute('aria-label')
 b.onclick=()=>{overview.close();choose(i)}
 return b
}
function choose(i){if(i!==first||shown!==track)load(i,null,shown)}
function renderLevels(){
 const tabs=$('level-tabs'),list=$('level-list'),free=shown!==way
 $('levels-title').textContent=ui(free?'freePlay':'levels')
 $('level-mode').textContent=free?'‹ '+ui('levels'):ui('freePlay')
 $('level-mode').onclick=()=>{shown=free?way:track===way?collections[0]:track;renderLevels();overview.scrollTop=0}
 tabs.hidden=!free
 tabs.replaceChildren()
 for(const c of collections){
  const b=document.createElement('button'),done=countSolved(c),total=visible(c)
  b.className='level-tab'
  b.setAttribute('role','tab')
  b.setAttribute('aria-selected',c===shown)
  b.setAttribute('aria-label',sizeName(c)+' · '+done+' / '+total)
  b.innerHTML='<span>'+gridIcon(c)+'</span><small>'+done+'/'+total+'</small>'
  b.onclick=()=>{shown=c;renderLevels()}
  tabs.append(b)
 }
 const layers=stages(shown),total=visible(shown),done=countSolved(shown)
 let hinted=0,sum=0,timed=0
 for(let p=0;p<total;p++){
  const i=atPosition(shown,p)
  if(solvedState(i)===1)hinted++
  const best=read('best'+i)
  if(best){sum+=best;timed++}
 }
 $('level-summary').textContent=tr(done+' von '+total+' gelöst',done+' of '+total+' solved')+(hinted?tr(' · '+hinted+' mit Tipp',' · '+hinted+' with hint'):'')+(timed?tr(' · Ø Bestzeit ',' · avg. best ')+fmt(sum/timed):'')
 list.replaceChildren()
 if(free){
  const intro=document.createElement('p')
  intro.className='lab-intro'
  intro.textContent=ui(shown.groups?'labIntro':'freeIntro')
  list.append(intro)
 }
 // Fifty levels each, lab groups, or one section per unlocked stage of a size.
 const sections=!free?Array.from({length:way.count/50},(_,t)=>[ui('level')+' '+(t*50+1)+'–'+(t+1)*50,null,50]):
  shown.shelves?shown.shelves.map(([group,count])=>[ui(group),ui(group+'Note'),count]):
  Array.from({length:layers},(_,t)=>[layers>1?tr('Rätsel ','Puzzles ')+(t*shown.layer+1)+'–'+(t+1)*shown.layer:null,t?tr('Schwerer als die Stufe davor.','Harder than the stage before.'):null,shown.layer])
 let p=0
 for(const [title,note,count] of sections){
  const ids=Array.from({length:count},(_,k)=>atPosition(shown,p+k))
  if(title){
   const h=document.createElement('h3'),small=document.createElement('small')
   h.textContent=title
   small.textContent=ids.filter(solvedState).length+'/'+count
   h.append(small)
   list.append(h)
  }
  if(note){
   const line=document.createElement('p')
   line.textContent=note
   list.append(line)
  }
  // The span of difficulty dots in this stage or group.
  const span=ids.map(gradeOf).filter(Boolean)
  if(span.length){
   const low=Math.min(...span),high=Math.max(...span),line=document.createElement('p')
   line.className='grade-range'
   line.textContent=tr('Schwierigkeit ','Difficulty ')+dots(low)+(high>low?tr(' bis ',' to ')+dots(high):'')
   line.setAttribute('aria-label',tr('Schwierigkeit ','Difficulty ')+low+(high>low?tr(' bis ',' to ')+high:'')+tr(' von 5',' of 5'))
   list.append(line)
  }
  const grid=document.createElement('div')
  grid.className='level-grid'
  ids.forEach((i,k)=>grid.append(cell(i,shown.groups?k+1:p+k+1)))
  list.append(grid)
  p+=count
 }
 const next=firstOpen(shown),button=$('level-next')
 button.hidden=next<0
 button.textContent=tr('Nächstes offenes: ','Next open: ')+(next<0?'':levelName(next,shown))
 button.onclick=()=>{overview.close();choose(next)}
}
function countSolved(c){
 let done=0
 for(let p=0;p<visible(c);p++)if(solvedState(atPosition(c,p)))done++
 return done
}
$('label').onclick=()=>{
 cancelPointers()
 shown=track
 renderLevels()
 overview.showModal()
 overview.querySelector('[aria-current]')?.scrollIntoView?.({block:'center'})
}
$('levels-close').onclick=()=>overview.close()
// Saved game: every zt: key of this browser. Importing merges, keeping the
// better best time, the better solved state and the union of practice positions.
function savedGame(){
 const data={}
 try{for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k);if(key.startsWith('zt:'))data[key]=localStorage.getItem(key)}}catch{}
 return {app:'SumFuse',version:2,data}
}
function mergeSave(current,incoming){
 const out={...current}
 for(const [key,value] of Object.entries(incoming)){
  if(!key.startsWith('zt:')||typeof value!=='string')continue
  const old=out[key]
  if(old===undefined)out[key]=value
  else if(/^zt:best\d+$/.test(key)){
   const x=Number(old)||0,y=Number(value)||0
   out[key]=String(x&&y?Math.min(x,y):x||y)
  }else if(/^zt:solved\d?$/.test(key)){
   let merged=''
   for(let i=0;i<Math.max(old.length,value.length);i++)merged+=Math.max(Number(old[i])||0,Number(value[i])||0)
   out[key]=merged
  }else if(key==='zt:drills'){
   try{
    const list=[...JSON.parse(old),...JSON.parse(value)]
    out[key]=JSON.stringify(list.filter((d,k)=>list.findIndex(e=>e.index===d.index&&String(e.cells)===String(d.cells))===k).slice(0,30))
   }catch{out[key]=value}
  }else out[key]=value
 }
 return out
}
$('export').onclick=async()=>{
 const text=JSON.stringify(savedGame()),name='sumfuse-'+new Date().toLocaleDateString('sv')+'.json'
 const file=typeof File==='function'?new File([text],name,{type:'application/json'}):null
 // Phones get the share sheet, so the file can go straight to another device.
 if(file&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file],title:'SumFuse'});return}catch(e){if(e?.name==='AbortError')return}
 }
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
 link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
$('import').onclick=()=>$('import-file').click()
$('import-file').onchange=async()=>{
 const file=$('import-file').files?.[0]
 $('import-file').value=''
 if(!file)return
 let incoming
 try{incoming=JSON.parse(await file.text())}catch{}
 $('settings').close()
 if(incoming?.app!=='SumFuse'||typeof incoming.data!=='object')return dialog(ui('saveGame'),tr('Diese Datei ist kein SumFuse-Spielstand.','This file is not a SumFuse saved game.'))
 // A save from before the easy-to-hard order only brings its settings along.
 const data={...incoming.data},older=data['zt:catalogue']!==CATALOGUE
 if(older)for(const key of Object.keys(data))if(outdated(key))delete data[key]
 const merged=mergeSave(savedGame().data,data)
 try{for(const [key,value] of Object.entries(merged))localStorage.setItem(key,value)}catch{}
 dialog(tr('Spielstand eingelesen','Saved game loaded'),older
  ?tr('Die Datei stammt aus der Zeit vor der neuen Rätselreihenfolge: Übernommen sind nur die Einstellungen. Das Spiel lädt neu.','This file predates the new puzzle order, so only the settings were taken over. The game will reload.')
  :tr('Fortschritt und Bestzeiten sind zusammengeführt. Das Spiel lädt neu.','Progress and best times have been merged. The game will reload.'))
 modal.querySelector('.primary').onclick=()=>location.reload()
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
 if(hash==='#5'&&demo>=0)load(demo,null,collectionOf(demo))
 else openCollection(collections[read('track')-1]||way)
 if(hash==='#5'||hash==='#sprint')try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function refreshLanguage(){
 language=languageFor(languagePreference,browserLanguages())
 translateStatic()
 $('cheer').refresh()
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
 $('cheer').refresh()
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
