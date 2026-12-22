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
  # The checks below play this board; the catalogue is regenerated, so place it.
  t.evaluate('levels[0]=[64,2,2,32,4,2,16,4,2];load(0)')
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
  # Straight into the next puzzle, with the outcome below the board.
  t.wait_for_function('index===1&&!cheer')
  print(t.locator('#note').inner_text())
  assert t.locator('#replay').is_visible()
  assert t.locator('.cheer,.slots').count()==0
  t.locator('#size').tap()
  assert t.locator('#size-menu button').count()==6
  t.locator('#size-menu button').nth(1).tap()
  assert t.locator('#size-menu').is_hidden()
  assert t.locator('.tile').count()==16
  t.locator('#hint').click()
  assert t.locator('.target').count()==1
  t.locator('#label').tap()
  assert t.locator('.level-grid button').count()==120
  t.locator('.level-tab').nth(5).tap()
  assert t.locator('.level-grid button').count()==150
  t.locator('.level-grid button').nth(2).tap()
  assert t.locator('#label').inner_text()=='Formen 3'
  assert t.locator('.tile.void').count()==t.evaluate('puzzle(index).filter(v=>!v).length')>0
  t.locator('#size').tap()
  t.locator('#size-menu button').nth(3).tap()
  assert t.locator('.tile').count()==36
  assert t.evaluate('document.body.scrollWidth')<=w
  t.locator('#size').tap()
  t.locator('#size-menu button').nth(4).tap()
  assert t.locator('.tile').count()==49
  top=t.locator('#board').bounding_box()['y']
  t.locator('#settings-open').click()
  t.locator('#feedback').select_option('2')
  t.locator('#settings-done').click()
  t.locator('#hint').click()
  assert t.locator('#note').get_attribute('data-explain')=='yes'
  assert t.locator('#board').bounding_box()['y']==top
