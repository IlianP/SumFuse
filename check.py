from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 for w,h in [(390,844),(1280,800),(360,640)]:
  t=b.new_page(viewport=dict(width=w,height=h),has_touch=True,locale="de-DE")
  t.on('pageerror',lambda e: print(e))
  t.goto(Path('SumFuse.html').resolve().as_uri())
  assert t.locator('#modal').is_visible()
  t.locator('#again').click()
  print(t.evaluate('[document.body.scrollWidth,document.body.scrollHeight]'))
  if w==390:t.screenshot(path='/tmp/view.png')
  tile=lambda i:t.locator('.tile').nth(i)
  tile(1).tap()
  assert 'Sackgasse' in t.locator('#cause').inner_text()
  t.locator('#undo').tap()
  t.locator('#settings-open').click()
  assert t.locator('#repo-link').get_attribute('href')=='https://github.com/IlianP/SumFuse'
  assert t.locator('#repo-link').inner_text()=='Quellcode auf GitHub'
  t.locator('#language').select_option('en')
  assert t.locator('#repo-link').inner_text()=='Source code on GitHub'
  t.locator('#language').select_option('de')
  t.locator('#quick').click()
  t.locator('#settings-done').click()
  for i,j in [(2,1),(5,8),(1,4),(8,7),(4,7),(7,6),(6,3),(0,3)]:
   if w>500: tile(i).drag_to(tile(j))
   else: tile(i).tap();tile(j).tap()
  print(t.locator('#modal').inner_text(timeout=1200))
  assert t.locator('#modal').is_visible()
  t.locator('#modal .primary').tap()
  t.locator('#four').tap()
  assert t.locator('.tile').count()==16
  t.locator('#hint').click()
  assert t.locator('.target').count()==1
