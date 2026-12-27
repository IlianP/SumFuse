// Browser preferences are followed until a language is explicitly chosen.
function languageFor(preference, languages){
 if(preference==='de'||preference==='en')return preference
 for(const locale of languages){
  const base=locale.toLowerCase().split('-')[0]
  if(base==='de'||base==='en')return base
 }
 return 'en'
}
let languagePreference='auto'
try{
 const saved=localStorage.getItem('zt:language')
 if(['de','en','auto'].includes(saved))languagePreference=saved
}catch{}
function browserLanguages(){
 if(typeof navigator==='undefined')return ['de']
 return navigator.languages?.length?navigator.languages:navigator.language?[navigator.language]:['de']
}
let language=languageFor(languagePreference,browserLanguages())
function tr(de,en){return language==='en'?en:de}
const strings={
 settings:['Einstellungen','Settings'],
 repository:['Quellcode auf GitHub','Source code on GitHub'],
 close:['Fertig','Done'],
 language:['Sprache','Language'],
 auto:['Automatisch (Browser)','Automatic (browser)'],
 quick:['Einmal tippen','Single-tap merges'],
 quickDescription:['Bei genau einem gleichen Nachbarn sofort verschmelzen.','Merge immediately when there is exactly one matching neighbor.'],
 feedback:['Fehlerfeedback','Error feedback'],
 feedbackDescription:['Bestimme, wie Sackgassen während des Spiels angezeigt werden.','Choose how dead ends are shown during play.'],
 off:['Aus','Off'],
 warning:['Warnung','Warning'],
 learning:['Lernen','Learn'],
 vibration:['Vibration','Vibration'],
 vibrationDescription:['Spürbares Feedback bei Zügen und Fehlern.','Feel feedback for moves and mistakes.'],
 vibrationUnavailable:['Vibration wird auf diesem Gerät oder Browser nicht unterstützt.','Vibration is unavailable on this device or browser.'],
 help:['Spielregeln','How to play'],
 ruleOpsTitle:['Rechensteine','Operators'],
 ruleOps:['×2 verdoppelt eine Zahl, +2 zählt zwei dazu – in beide Richtungen. Jeder Stein wirkt nur einmal.','×2 doubles a number, +2 adds two – either way round. Each tile works only once.'],
 previous:['Vorheriges Rätsel','Previous puzzle'],
 next:['Nächstes Rätsel','Next puzzle'],
 goal:['Ziel','Goal'],
 time:['Zeit','Time'],
 best:['Bestzeit','Best time'],
 board:['Spielfeld','Game board'],
 undo:['Zurück','Undo'],
 restart:['Neustart','Restart'],
 hint:['Tipp','Hint'],
 replay:['↺ Nochmal','↺ Again'],
 cheer:['Feier-Animation','Celebration'],
 cheerDescription:['Kurze Animation nach jedem gelösten Rätsel. Antippen überspringt sie.','Short animation after every solved puzzle. Tap to skip it.'],
 cheerReduced:['Aus, weil dein Gerät Bewegungen reduziert.','Off because your device reduces motion.'],
 practice:['Fehlertraining','Mistake practice'],
 training:['Training','Practice'],
 tutorial:['Tutorial','Tutorial'],
 letsGo:['Los geht’s','Let’s go'],
 tutorialStart:['▶ Tutorial','▶ Tutorial'],
 ruleMergeTitle:['Verschmelzen','Merge'],
 ruleMerge:['Zwei gleiche Nachbarn, waagrecht oder senkrecht. Das Ziel verdoppelt sich, die Quelle wird leer.','Two equal neighbors, horizontal or vertical. The destination doubles, the source becomes empty.'],
 ruleGoalTitle:['Eine Kachel','One tile'],
 ruleGoal:['Verschmelze das ganze Brett zu einer einzigen Zahl.','Merge the whole board into a single number.'],
 ruleDirectionTitle:['Richtung zählt','Direction matters'],
 ruleDirection:['Leere Felder bleiben leer. Eine Lücke trennt Zahlen für immer.','Empty cells stay empty. A gap separates numbers for good.'],
 ruleControlsTitle:['Tippen oder ziehen','Tap or drag'],
 ruleControls:['Nur ein Partner? Einmal tippen. Sonst Ziel antippen oder hinziehen.','Only one partner? Tap once. Otherwise tap the destination or drag.'],
 toolUndo:['↶ Zurück: Zug zurücknehmen','↶ Undo: take back a move'],
 toolHint:['💡 Tipp: ohne Bestzeit','💡 Hint: no best time'],
 toolTimer:['⏱ Uhr startet mit dem ersten Zug','⏱ Timer starts on your first move'],
 toolTwo:['✌ Zwei Finger: zwei Paare zugleich','✌ Two fingers: two pairs at once'],
 toolPractice:['↺ Fehlertraining: Sackgassen üben','↺ Mistake practice: replay dead ends'],
 nerd:['Nerd-Modus','Nerd mode'],
 nerdDescription:['Zeigt über dem Brett, wie viele Züge möglich und wie viele davon lösbar sind, dazu dein Tempo.','Shows above the board how many moves are possible, how many of them stay solvable, and your pace.'],
 level:['Level','Level'],
 levels:['Level','Levels'],
 freePlay:['Freies Spiel','Free play'],
 freeIntro:['Alle Rätsel nach Brettgröße, ohne Reihenfolge. Gelöste zählen auch bei den Leveln.','Every puzzle by board size, in any order. Solved ones also count in the levels.'],
 legendSolved:['gelöst','solved'],
 legendHint:['mit Tipp','with hint'],
 legendOpen:['offen','open'],
 lab:['Labor','Lab'],
 labIntro:['Experimentelle Rätselarten zum Ausprobieren.','Experimental puzzle types to try out.'],
 shapes:['Formen','Shapes'],
 shapesNote:['Ringe, Kreuze und andere Formen mit Aussparungen.','Rings, crosses and other shapes with cut-outs.'],
 gaps:['Lücken','Gaps'],
 gapsNote:['Zufällige feste Lücken im Brett.','Random fixed gaps in the board.'],
 cascade:['Kaskaden','Cascades'],
 cascadeNote:['Lange Verdopplungsketten mit Werten bis 1024.','Long doubling chains with values up to 1024.'],
 traps:['Fallen','Traps'],
 trapsNote:['Klassisches 5 × 5, ausgewählt nach versteckten Fallen.','Classic 5 × 5, picked for hidden traps.'],
 saveGame:['Spielstand','Saved game'],
 saveDescription:['Fortschritt, Bestzeiten und Einstellungen als Datei sichern und auf einem anderen Gerät einlesen. Beim Einlesen bleibt jeweils das bessere Ergebnis erhalten.','Back up progress, best times and settings as a file and load them on another device. Importing always keeps the better result.'],
 export:['Exportieren','Export'],
 import:['Importieren','Import'],
 anchor:['Anker','Anchor'],
 anchorNote:['Eine große Zahl hält die Hälfte – drumherum muss alles in der richtigen Reihenfolge zu ihr wachsen.','One big number holds half – everything around it has to grow towards it in the right order.'],
 double:['×2','×2'],
 doubleNote:['Ein ×2-Stein verdoppelt die Zahl, die mit ihm verschmilzt – in beide Richtungen, das Ergebnis landet im Zielfeld. Welche Zahl bekommt ihn?','A ×2 tile doubles the number it merges with – either way round, the result lands on the target. Which number gets it?'],
 halve:['×2 und ÷2','×2 and ÷2'],
 halveNote:['Dazu ein ÷2-Stein, der eine Zahl halbiert. Damit werden große Zahlen wieder klein.','Plus a ÷2 tile that halves a number. Big numbers can shrink again.'],
 sums:['×2 und +2','×2 and +2'],
 sumsNote:['Mehrere Rechensteine auf einem Brett, auch mit ungeraden Zahlen. Es gibt nur ein mögliches Endergebnis: das Ziel über dem Brett.','Several operators on one board, odd numbers included. Only one final number is possible: the goal above the board.'],
 ones:['Einsen','Ones'],
 onesNote:['Fast nur Einsen und ein paar Lücken. Alle passen zu allen – welche Paare du bildest, entscheidet, ob die Zweier und Vierer später noch zueinanderfinden.','Almost only ones and a few gaps. Everything matches – which pairs you form decides whether the twos and fours can still meet later.']
}
function ui(key){return tr(...strings[key])}
function translateStatic(){
 if(document.documentElement){
  document.documentElement.lang=language
  document.title=tr('SumFuse · Zahlenrätsel','SumFuse · Number puzzle')
 }
 if(typeof document.querySelectorAll!=='function')return
 document.querySelectorAll('[data-i18n]').forEach(node=>{node.textContent=ui(node.dataset.i18n)})
 document.querySelectorAll('[data-i18n-label]').forEach(node=>{node.setAttribute('aria-label',ui(node.dataset.i18nLabel));if(node.tagName==='BUTTON')node.title=ui(node.dataset.i18nLabel)})
}
