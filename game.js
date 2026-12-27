const levels=LEVELS
// Difficulty dots 1–5 per catalogue index (grades.txt, inserted by build.py).
const grades=/*GRADES*/''
// Places of the leap and gap puzzles within their size (mix.json, inserted by build.py).
const mix=/*MIX*/[]
// The levels: catalogue indices from easy to hard, all sizes and kinds mixed
// (path.json, inserted by build.py).
const path=/*PATH*/[]
// Collections in catalogue order. Best times are stored per catalogue index,
// so new collections are only ever appended.
const collections=[
 {id:'3',size:3,count:100,stage:100},
 {id:'4',size:4,count:300,stage:100,leaps:30,gaps:30},
 {id:'5',size:5,count:300,stage:100,leaps:30,gaps:30},
 {id:'6',size:6,count:300,stage:100,leaps:30,gaps:30},
 {id:'7',size:7,count:300,stage:100,leaps:30,gaps:30},
 {id:'lab',count:150,groups:[['shapes',20],['gaps',20],['cascade',20],['traps',20],['anchor',20],['double',20],['halve',10],['ones',20]],late:[['sums',48]]}
]
{
 let start=0
 for(const c of collections){c.start=start;start+=c.count}
 // ids lists a collection in playing order. Leap puzzles (a step of the
 // number ladder is missing) and then gap puzzles (fixed gaps, many ones, a
 // small total) were added later, so they follow the lab in the catalogue,
 // but are played among the others of their size by difficulty.
 for(const c of collections)c.ids=Array.from({length:c.count},(_,p)=>c.start+p)
 let k=0
 for(const kind of ['leaps','gaps'])for(const c of collections)
  for(let n=c[kind]||0;n--;k++)c.ids.splice(mix[k]??c.ids.length,0,start+k)
 // Lab groups added after those follow them in the catalogue.
 for(const c of collections){
  for(const [,count] of c.late||[])for(let n=count;n--;k++)c.ids.push(start+k)
  if(c.groups)c.shelves=[...c.groups,...c.late]
 }
 // A stage opens the next one after c.stage solved puzzles; it shows c.layer.
 for(const c of collections)if(c.stage)c.layer=c.ids.length*c.stage/c.count
}
const home=[],place=[]
for(const c of collections)c.ids.forEach((i,p)=>{home[i]=c;place[i]=p})
// The 5 × 5 board that shows the two-finger move (link #5): its bottom row
// holds four 4s whose outer two pairs can be merged at once.
const DEMO='8,8,16,8,8,8,8,16,32,16,4,16,64,128,32,2,8,32,16,64,2,4,4,4,4'
const demo=levels.findIndex(a=>a.join()===DEMO)
// The levels are the main game; they only borrow puzzles of the collections,
// so a puzzle has one best time wherever it is played.
const way={id:'path',ids:path,count:path.length}
function collectionOf(i){
 return home[i]||collections[0]
}
function puzzle(i){return levels[i]}
// Operator tiles are stored as negative codes: -2 doubles a number, -1 halves
// it, -3 adds two. A number and an operator merge in either direction; the
// result lands on the target cell. Operators never merge with each other.
const OPS={'-3':{apply:v=>v+2,label:'+2'},'-2':{apply:v=>v*2,label:'×2'},'-1':{apply:v=>v/2,label:'÷2'}}
function label(v){return v<0?OPS[v].label:v}
function hasOps(a){return a.some(v=>v<0)}
function fits(x,y){
 if(x>0&&y>0)return x===y
 if(x<0&&y>0)return Number.isInteger(OPS[x].apply(y))
 if(x>0&&y<0)return Number.isInteger(OPS[y].apply(x))
 return false
}
function pair(a,i,j){
 const n=Math.sqrt(a.length)
 return !!a[i]&&!!a[j]&&fits(a[i],a[j])&&Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))===1
}
function legalMoves(a){
 const adj=neighbors[a.length],moves=[]
 for(let i=0;i<a.length;i++)if(a[i])for(const j of adj[i])if(a[j]&&fits(a[i],a[j]))moves.push([i,j])
 return moves
}
function merge(a,i,j){
 const b=a.slice()
 b[j]=a[i]<0?OPS[a[i]].apply(a[j]):a[j]<0?OPS[a[j]].apply(a[i]):a[j]*2
 b[i]=0
 return b
}
// The single number left at the end. With operators it depends on which
// numbers get doubled or halved, so it is read off a solution.
function target(a,memo){
 if(!hasOps(a))return a.reduce((s,v)=>s+v,0)
 let b=a
 for(let m;(m=solve(b,memo))&&m!==true;)b=merge(b,...m)
 return b.filter(Boolean).length===1?b.find(Boolean):0
}
const neighbors={}
for(const n of [3,4,5,6,7]){
 const cells=Array.from({length:n*n},(_,i)=>i)
 neighbors[n*n]=cells.map(i=>cells.filter(j=>Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))===1))
}
function solve(a,memo=new Map()){
 const key=a.join(',')
 if(memo.has(key))return memo.get(key)
 if(hasOps(a))return solveOps(a,memo,key)
 let count=0,min=Infinity
 for(const x of a)if(x){count++;min=Math.min(min,x)}
 if(count===1)return true
 // Every smallest tile must meet a matching neighbor before any larger merge is needed.
 const adj=neighbors[a.length]
 let i=-1,degree=5
 for(let k=0;k<a.length;k++)if(a[k]===min){
  let d=0
  for(const j of adj[k])if(a[j]===min)d++
  if(!d)return false
  if(d<degree){degree=d;i=k}
 }
 // No later merge can reconnect disconnected regions.
 const seen=new Uint8Array(a.length),queue=[i]
 seen[i]=1
 for(let k=0;k<queue.length;k++)for(const j of adj[queue[k]]){
  if(a[j]&&!seen[j]){seen[j]=1;queue.push(j)}
 }
 if(queue.length!==count)return false
 for(const j of adj[i])if(a[j]===min){
  for(const [u,v] of [[i,j],[j,i]])if(solve(merge(a,u,v),memo)){
   const move=[u,v]
   memo.set(key,move)
   return move
  }
 }
 memo.set(key,false)
 return false
}

// Boards with operator tiles. Numbers only grow while no halving tile is
// left, so the first move of a smallest number can always be played first:
// it is enough to try the moves of one smallest number. A halving tile can
// create new small numbers later, so then every move is tried.
function solveOps(a,memo,key){
 const adj=neighbors[a.length]
 let count=0,min=Infinity,halves=false,start=-1
 for(let k=0;k<a.length;k++){
  const v=a[k]
  if(!v)continue
  count++
  start=k
  if(v===-1)halves=true
  if(v>0)min=Math.min(min,v)
 }
 if(count===1)return a[start]>0
 const seen=new Uint8Array(a.length),queue=[start]
 seen[start]=1
 for(let k=0;k<queue.length;k++)for(const j of adj[queue[k]]){
  if(a[j]&&!seen[j]){seen[j]=1;queue.push(j)}
 }
 let moves
 if(queue.length!==count)moves=[]
 else if(halves)moves=legalMoves(a)
 else{
  let best=null
  for(let k=0;k<a.length;k++)if(a[k]===min){
   const own=[]
   for(const j of adj[k])if(a[j]&&fits(a[k],a[j]))own.push([k,j],[j,k])
   if(!best||own.length<best.length)best=own
   if(!own.length)break
  }
  moves=best||[]
 }
 for(const m of moves)if(solve(merge(a,...m),memo)){
  memo.set(key,m)
  return m
 }
 memo.set(key,false)
 return false
}

// A component of values <= v can only lose mass in multiples of 2v.
// Empty cells never refill and larger tiles never become smaller.
function components(cells,limit){
 const adj=neighbors[cells.length],seen=new Set(),parts=[]
 for(let i=0;i<cells.length;i++){
  if(!cells[i]||cells[i]>limit||seen.has(i))continue
  const part=[i]
  seen.add(i)
  for(const k of part)for(const j of adj[k]){
   if(cells[j]&&cells[j]<=limit&&!seen.has(j)){part.push(j);seen.add(j)}
  }
  parts.push(part)
 }
 return parts.sort((a,b)=>a.length-b.length)
}
function canPair(group,n){
 const remaining=new Set(group)
 function match(){
  if(!remaining.size)return true
  const i=remaining.values().next().value
  remaining.delete(i)
  for(const j of neighbors[n][i])if(remaining.delete(j)){
   if(match())return true
   remaining.add(j)
  }
  remaining.add(i)
  return false
 }
 return match()
}
function diagnose(before,after,memo){
 if(hasOps(before))return diagnoseOps(before,after,memo)
 const from=before.findIndex((v,i)=>v&&!after[i])
 const to=before.findIndex((v,i)=>after[i]>v)
 const n=Math.sqrt(after.length),goal=after.reduce((s,v)=>s+v,0)
 const reverse=!!solve(merge(before,to,from),memo)
 const result=(kind,marked,title,text)=>({kind,marked,title,text,from,to,reverse})
 const parts=components(after,goal)
 if(parts.length>1)return result('split',parts[0],tr('Brett geteilt','Board disconnected'),tr('Das leere Feld trennt die markierten Kacheln vom Rest. Über eine Lücke kann keine Zahl mehr zur anderen Seite gelangen.','The empty space separates the highlighted tiles from the rest. No tile can cross the gap.'))
 for(let v=1;v<goal;v*=2){
  for(const group of components(after,v)){
   const sum=group.reduce((s,i)=>s+after[i],0)
   if(group.length===1){
    const i=group[0]
    const diagonal=after.findIndex((x,j)=>x===v&&Math.abs(i%n-j%n)===1&&Math.abs(Math.floor(i/n)-Math.floor(j/n))===1)
    if(diagonal>=0)return result('diagonal',[i,diagonal],tr('Nur diagonal','Only diagonal'),tr('Die markierte '+v+' hat nur diagonal Kontakt zur anderen '+v+'. Direkt daneben ist kein passender Partner mehr möglich.','The highlighted '+v+' is only diagonally adjacent to the other '+v+'. No matching neighbor can form next to it.'))
    return result('alone',group,tr('Partner fehlt','Missing partner'),tr('Die markierte '+v+' ist von leeren Feldern oder größeren Zahlen umgeben. Neben ihr kann keine weitere '+v+' entstehen.','The highlighted '+v+' is surrounded by empty cells or larger numbers. Another '+v+' cannot form next to it.'))
   }
   const equal=group.every(i=>after[i]===v)
   if(sum%(2*v)){
    if(equal)return result('odd',group,tr('Eine bleibt übrig','One left over'),tr('Die '+group.length+' markierten '+v+'er können nur untereinander Paare bilden. Für die letzte '+v+' fehlt dann ein Partner.','The '+group.length+' highlighted tiles of '+v+' can only pair with each other. The last '+v+' will have no partner.'))
    return result('sum',group,tr('Gruppe abgeschnitten','Isolated group'),tr('Die markierten Zahlen ergeben '+sum+'. Aus dieser Gruppe kommen nur Werte ab '+2*v+' heraus. Beim Paaren bleibt der Wert '+sum%(2*v)+' übrig.','The highlighted numbers sum to '+sum+'. They can only combine into multiples of '+2*v+'. The value '+sum%(2*v)+' is left over.'))
   }
   if(equal&&!canPair(group,after.length))return result('pair',group,tr('Paare blockiert','Blocked pairs'),tr('Die Gruppe hat zwar '+group.length+' Kacheln, aber keine Aufteilung in benachbarte Paare. Mindestens zwei '+v+'er bleiben getrennt.','The group has '+group.length+' tiles but cannot be divided into adjacent pairs. At least two tiles of '+v+' remain unmatched.'))
  }
 }
 const value=after[to]
 const limit=ceiling(after)
 const reason=tr('Du kannst nicht alle Zahlen auf mindestens '+(limit*2)+' bringen. ','You cannot merge every number up to at least '+(limit*2)+'. ')
 const deep=(...args)=>({...result(...args),limit})
 if(reverse)return deep('direction',[to],tr('Falsche Richtung','Wrong direction'),reason+tr('Ziehe die beiden '+before[from]+'er andersherum zusammen. Dann steht die '+value+' am richtigen Ende.','Merge the two '+before[from]+' tiles in the opposite direction. The '+value+' will then be at the correct end.'))
 const valid=neighbors[before.length][from].filter(j=>pair(before,from,j)&&solve(merge(before,from,j),memo))
 if(valid.length)return deep('neighbor',[to,...valid],tr('Falscher Nachbar','Wrong neighbor'),reason+tr('Verbinde die '+before[from]+' am Pfeil mit einem anderen markierten Nachbarn.','Merge the '+before[from]+' at the arrow with another highlighted neighbor.'))
 return deep('order',[to],tr('Andere Paarung nötig','Different pair needed'),reason+tr('Dieses Paar scheitert in beiden Richtungen. Beginne mit einem anderen Paar.','This pair fails in either direction. Start with a different pair.'))
}

// Operators change the total, so the sum and pairing arguments above do
// not hold. What still holds: gaps never close, and while no halving tile
// is left a smallest number needs an equal neighbor or an operator.
function diagnoseOps(before,after,memo){
 const from=before.findIndex((v,i)=>v&&!after[i])
 const to=before.findIndex((v,i)=>v!==after[i]&&after[i])
 const reverse=!!solve(merge(before,to,from),memo)
 const result=(kind,marked,title,text)=>({kind,marked,title,text,from,to,reverse})
 const parts=components(after,Infinity)
 if(parts.length>1)return result('split',parts[0],tr('Brett geteilt','Board disconnected'),tr('Das leere Feld trennt die markierten Kacheln vom Rest. Über eine Lücke kann keine Zahl mehr zur anderen Seite gelangen.','The empty space separates the highlighted tiles from the rest. No tile can cross the gap.'))
 const adj=neighbors[after.length],numbers=after.filter(v=>v>0)
 if(!after.includes(-1)&&numbers.length){
  const min=Math.min(...numbers)
  const i=after.findIndex((v,k)=>v===min&&!adj[k].some(j=>after[j]&&fits(v,after[j])))
  if(i>=0)return result('alone',[i],tr('Partner fehlt','Missing partner'),tr('Die markierte '+min+' hat weder eine gleiche Zahl noch einen Rechenstein neben sich. Kleinere Zahlen gibt es nicht mehr, also bleibt sie übrig.','The highlighted '+min+' has neither an equal number nor an operator next to it. Nothing smaller is left, so it stays behind.'))
 }
 const ops=before.filter(v=>v<0).length,used=ops-after.filter(v=>v<0).length
 if(reverse)return result('direction',[to],tr('Falsche Richtung','Wrong direction'),tr('Andersherum ziehen: Das Ergebnis muss auf dem anderen Feld landen.','Merge the other way round: the result has to land on the other cell.'))
 const valid=neighbors[before.length][from].filter(j=>pair(before,from,j)&&solve(merge(before,from,j),memo))
 if(valid.length)return result('neighbor',[to,...valid],tr('Falscher Nachbar','Wrong neighbor'),tr('Verbinde die Kachel am Pfeil mit einem anderen markierten Nachbarn.','Merge the tile at the arrow with another highlighted neighbor.'))
 return result('order',[to],tr('Andere Paarung nötig','Different pair needed'),used?tr('Dieser Rechenstein war für eine andere Zahl gedacht. Am Ende passt die Summe sonst nicht mehr zu einer einzigen Zahl.','This operator was meant for a different number. Otherwise the total no longer adds up to a single number.'):tr('Dieses Paar scheitert in beiden Richtungen. Beginne mit einem anderen Paar.','This pair fails in either direction. Start with a different pair.'))
}

// Highest achievable minimum. Reordering disjoint merges lets us process
// the smallest remaining value first, just as in solve().
function ceiling(cells,cache=new Map()){
 const key=cells.join(',')
 if(cache.has(key))return cache.get(key)
 const min=Math.min(...cells.filter(Boolean)),adj=neighbors[cells.length]
 // A smallest tile without an equal neighbor caps the minimum for good.
 let i=-1,degree=5
 for(let k=0;k<cells.length;k++)if(cells[k]===min){
  let d=0
  for(const j of adj[k])if(cells[j]===min)d++
  if(d<degree){degree=d;i=k}
 }
 let top=min
 if(degree)for(const j of adj[i])if(cells[j]===min){
  top=Math.max(top,ceiling(merge(cells,i,j),cache),ceiling(merge(cells,j,i),cache))
 }
 cache.set(key,top)
 return top
}

// Both sources refer to the unchanged board. Multiple assignments are fine
// only when they leave exactly the same numbers on the same cells.
function doubleMove(cells,p,q){
 if(p.i===q.i)return {error:tr('Berühre zwei verschiedene Startfelder.','Touch two different source tiles.')}
 const targets=(x,y)=>neighbors[cells.length][x.i].filter(j=>
  j!==y.i&&pair(cells,x.i,j)&&(x.target===undefined||x.target===j))
 const left=targets(p,q),right=targets(q,p)
 if(!left.length||!right.length)return {error:tr('Für zwei Paare brauchst du vier verschiedene Kacheln.','Two merges require four distinct tiles.')}
 let result
 for(const j of left)for(const k of right){
  if(j===k)continue
  const next=merge(merge(cells,p.i,j),q.i,k)
  if(result&&next.some((v,i)=>result.next[i]!==v))return {error:tr('Mehrere Ziele möglich. Ziehe beide Zahlen gezielt oder spiele einzeln.','Multiple destinations are possible. Drag both tiles to their targets or play them separately.')}
  result={next,moves:[[p.i,j],[q.i,k]]}
 }
 return result||{error:tr('Beide Zahlen brauchen dasselbe Ziel. Wähle zwei getrennte Paare.','Both tiles need the same destination. Choose two separate pairs.')}
}

function explainDouble(before,after,actions,memo){
 const [first,second]=actions
 const a=merge(before,...first),b=merge(before,...second)
 const safeA=!!solve(a,memo),safeB=!!solve(b,memo)
 // Explain the combined board without assuming either intermediate board
 // was solvable. A reverse move must be checked against the other merge.
 const cause=diagnose(safeA?a:b,after,memo)
 if(['order','neighbor','direction'].includes(cause.kind)){
  const marked=actions.map(m=>m[1])
  const text=safeA&&safeB?tr('Einzeln funktionieren beide Züge. Zusammen verhindern sie die Lösung. Spiele nur einen davon und ändere dann die Paarung.','Each move works on its own. Together they make the puzzle unsolvable. Play one and then choose a different pair.'):
   !safeA&&!safeB?tr('Beide Teilzüge führen schon einzeln in eine Sackgasse. Wähle andere Ziele.','Both moves lead to dead ends on their own. Choose different destinations.'):
   tr('Nur der Teilzug zur markierten '+after[marked[safeA?1:0]]+' verbaut die Lösung. Versuche den anderen zuerst.','Only the move to the highlighted '+after[marked[safeA?1:0]]+' blocks the solution. Try the other one first.')
  return {marked:safeA===safeB?marked:[marked[safeA?1:0]],text,title:tr('Doppelzug prüfen','Check double move')}
 }
 return {...cause,reverse:false}
}

// Learn-mode reasons for a hint: why this partner, why this direction and
// how many of the current moves would block the puzzle.
function explainHint(a,[i,j],memo){
 if(hasOps(a))return explainOpsHint(a,[i,j],memo)
 const v=a[i],adj=neighbors[a.length],parts=[]
 const moves=legalMoves(a),blocked=moves.filter(m=>!solve(merge(a,...m),memo)).length
 const partners=k=>adj[k].filter(x=>a[x]===v)
 if(partners(i).length===1&&partners(j).length===1)parts.push(tr('Diese beiden '+v+'er haben nur einander.','These two '+v+'s only have each other.'))
 else if(partners(i).length===1)parts.push(tr('Die '+v+' hat nur diesen einen Partner.','This '+v+' has no other partner.'))
 else{
  const other=partners(i).find(k=>k!==j&&!solve(merge(a,i,k),memo)&&!solve(merge(a,k,i),memo))
  if(other!==undefined)parts.push(tr('Mit der anderen '+v+': ','With the other '+v+': ')+consequence(a,merge(a,i,other),memo))
  else if(v===Math.min(...a.filter(Boolean)))parts.push(tr('Kleinste Zahlen zuerst: '+v+'er wachsen nur miteinander.','Smallest first: '+v+'s only grow with each other.'))
 }
 const back=merge(a,j,i)
 parts.push(solve(back,memo)?tr('Die Richtung ist hier egal.','Either direction works here.'):tr('Andersherum: ','Reversed: ')+consequence(a,back,memo))
 if(blocked)parts.push(tr(blocked+' von '+moves.length+' möglichen Zügen wären Sackgassen.',blocked+' of '+moves.length+' possible moves would be dead ends.'))
 return parts.join(' ')
}
function explainOpsHint(a,[i,j],memo){
 const parts=[],moves=legalMoves(a),blocked=moves.filter(m=>!solve(merge(a,...m),memo)).length
 const op=a[i]<0?a[i]:a[j]<0?a[j]:0
 if(op){
  const n=a[i]<0?a[j]:a[i]
  parts.push(tr('Diese '+n+' braucht den '+label(op)+'-Stein: Erst damit geht die Rechnung am Ende auf.','This '+n+' needs the '+label(op)+' tile: only then does everything add up in the end.'))
 }
 const back=merge(a,j,i)
 parts.push(solve(back,memo)?tr('Die Richtung ist hier egal.','Either direction works here.'):tr('Andersherum: ','Reversed: ')+consequence(a,back,memo))
 if(blocked)parts.push(tr(blocked+' von '+moves.length+' möglichen Zügen wären Sackgassen.',blocked+' of '+moves.length+' possible moves would be dead ends.'))
 return parts.join(' ')
}
function consequence(before,after,memo){
 const d=diagnose(before,after,memo),v=after[d.marked[0]]
 switch(d.kind){
  case 'split':return tr('Die Lücke würde das Brett teilen.','the gap would split the board.')
  case 'alone':return tr('Eine '+v+' bliebe ohne Partner.','a '+v+' would be left without a partner.')
  case 'diagonal':return tr('Zwei '+v+'er stünden nur diagonal.','two '+v+'s would only touch diagonally.')
  case 'odd':return tr('Eine '+v+' bliebe übrig.','one '+v+' would be left over.')
  case 'sum':return tr('Eine Gruppe kleiner Zahlen ginge nicht mehr auf.','a group of small numbers could no longer add up.')
  case 'pair':return tr('Die '+v+'er ließen sich nicht mehr paaren.','the '+v+'s could no longer pair up.')
 }
 if(d.limit===undefined)return tr('Das rächt sich später.','it backfires later.')
 return tr('Das rächt sich später – nicht alles käme mehr über '+d.limit+' hinaus.','it backfires later – not everything could grow past '+d.limit+'.')
}
