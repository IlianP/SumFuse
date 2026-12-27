from pathlib import Path
import json,base64
read=lambda f:Path(f).read_text()
game=read('i18n.js')+'\n'+read('game.js').replace('LEVELS',read('levels.json')).replace("/*GRADES*/''",json.dumps(read('grades.txt').strip())).replace("/*MIX*/[]",read('mix.json').strip()).replace("/*PATH*/[]",read('path.json').strip())
icon=base64.b64encode(Path('favicon.png').read_bytes()).decode()
ico=base64.b64encode(Path('favicon.ico').read_bytes()).decode()
html=read('index.html').replace('FAVICON_DATA',icon).replace('GAME',game).replace('APP',read('app.js'))
Path('SumFuse.html').write_text(html)
Path('worker.mjs').write_text('const html='+json.dumps(html,ensure_ascii=False)+'\nconst icon='+json.dumps(ico)+'''
export default {
 fetch(request){
  const path=new URL(request.url).pathname
  if(path==="/favicon.ico")return new Response(request.method==="HEAD"?null:Uint8Array.from(atob(icon),c=>c.charCodeAt(0)),{headers:{"Content-Type":"image/x-icon","Cache-Control":"public, max-age=86400","X-Content-Type-Options":"nosniff"}})
  if(path!=="/")return new Response(null,{status:404})
  return new Response(request.method==="HEAD"?null:html,{headers:{
    "Content-Type":"text/html; charset=utf-8",
    "Cache-Control":"no-cache",
    "Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
    "X-Content-Type-Options":"nosniff"
  }})
 }
}
''')
