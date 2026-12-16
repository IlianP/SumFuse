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
 previous:['Vorheriges Rätsel','Previous puzzle'],
 next:['Nächstes Rätsel','Next puzzle'],
 single:['Einzel','Solo'],
 sprint:['3er-Sprint','3-puzzle sprint'],
 goal:['Ziel','Goal'],
 time:['Zeit','Time'],
 best:['Bestzeit','Best time'],
 board:['Spielfeld','Game board'],
 undo:['Zurück','Undo'],
 restart:['Neustart','Restart'],
 hint:['Tipp','Hint'],
 retry:['Erneut spielen','Play again'],
 practice:['Fehlertraining','Mistake practice'],
 training:['Training','Practice']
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
