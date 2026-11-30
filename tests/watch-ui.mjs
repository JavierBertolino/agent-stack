// Browser regression suite, kept separate from the stdlib-only installer tests.
// node tests/watch-ui.mjs /path/to/node_modules
// Requires development-only playwright (and a local Chromium installation).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = process.argv[2]
  ? await import(pathToFileURL(resolve(process.argv[2], 'playwright/index.mjs')))
  : await import('playwright');
const root = new URL('../', import.meta.url);
const template = await readFile(new URL('.agent-stack/templates/watch/watch.html', root), 'utf8');
const atlas = await readFile(new URL('.agent-stack/templates/watch/characters.json', root), 'utf8');
const office = await readFile(new URL('.agent-stack/templates/watch/office.js', root), 'utf8');
const pageHTML = template.replaceAll('__ASTACK_RUN__', 'latest').replace('__ASTACK_CHARACTERS__', atlas)
  .replace('__ASTACK_OFFICE__',office);
const fixtureEvents = [];
const note = (agent, kind, doing) => add('note', { agent, kind, doing });
function add(type, detail) {
  fixtureEvents.push({ type, detail:typeof detail === 'string' ? detail : JSON.stringify(detail),
    runId:'alpha', phase:'implement', ts:new Date(Date.UTC(2026, 10, 18, 4, 0, fixtureEvents.length)).toISOString(),
    _offset:fixtureEvents.length });
}
add('agent-start', { agent:'resolver', model:'observed/coordinator', variant:'max' });
add('handoff', { phase:'implement', targetAgent:'developer', artifacts:{ acceptanceCriteria:['Implement keyboard controls without a framework.'] } });
add('agent-start', { agent:'developer', model:'observed/builder', variant:'high' });
note('developer', 'thought', 'I will keep keyboard handling separate so click and key input share the same calculator state.');
const longCommand = 'node --test tests/calculator.test.js\n' + 'full command line must not be truncated '.repeat(9);
note('developer', 'command', longCommand);
note('developer', 'result', '12 tests passed, exit 0.');
note('resolver', 'thought', 'The implementation is ready; next I will request design review.');
add('report', { role:'design-qa', status:'done', verdict:'BLOCKING', results:'Contrast fails on the error label.',
  nextAction:'Developer should fix the error state.',
  commands:[{ command:'check-contrast --selector .error', result:'3.1:1', exitCode:1 }], blockers:['Error label contrast'] });
add('handoff', { phase:'rework', targetAgent:'design-qa', verification:{ plan:['Review the revised error label.'] } });
add('report', { role:'design-qa', status:'done', verdict:'BLOCKING', results:'Still below the agreed contrast.' });
note('designer', 'activity', '<img src=x onerror=alert(1)> Render as text, never HTML.');
add('usage', { agent:'resolver', model:'observed/coordinator', source:'self-reported' });
// Harness transcript for an agent that emitted no notes at all.
const transcript = [];
const tx = (kind, extra) => transcript.push({ id:'t' + transcript.length, seq:transcript.length + 1, agent:'mobile-qa',
  harness:'claude-code', session:'abcd1234', subagent:'f00d', kind,
  ts:new Date(Date.UTC(2026, 10, 18, 4, 1, transcript.length)).toISOString(), ...extra });
tx('prompt', { role:'delegation', text:'You are mobile-qa for run alpha.' });
tx('thinking', { text:'Checking the 375px layout before taking screenshots.' });
tx('tool', { tool:'Bash', title:'npx playwright test --project=mobile', input:'{"command":"npx playwright test --project=mobile"}', callId:'c1' });
tx('thinking', { text:'', hidden:true });
tx('text', { text:'<img src=x onerror=alert(1)> Layout fits at 375px.' });
const state = { runId:'alpha', changeId:'Calculator delivery', phase:'implement' };
const meta = { harness:{ name:'OpenCode', platforms:['opencode'], version:'0.1.4', source:'Project configuration' },
  models:{ resolver:{ model:'config/coordinator', variant:'low' },
  developer:{ model:'config/builder', variant:'max' }, designer:{ model:'config/designer', variant:'high' } },
  jev:{ model:'jev-latest', provider:'none' } };
const server = createServer((req,res) => {
  const url = new URL(req.url,'http://local');
  let result;
  if (url.pathname === '/') { res.setHeader('Content-Type','text/html'); res.end(pageHTML); return; }
  if (url.pathname === '/api/runs') result = { runs:[{ runId:'alpha' },{ runId:'beta' }] };
  if (url.pathname === '/api/meta') result = meta;
  if (url.pathname === '/api/state') result = url.searchParams.get('run') === 'beta'
    ? { runId:'beta', changeId:'A different run', phase:'awaiting_merge' } : state;
  if (url.pathname === '/api/transcript') {
    const list = url.searchParams.get('run') === 'beta' ? [] : transcript;
    const since = Number(url.searchParams.get('since')) || 0;
    result = { enabled:true, entries:list.filter(e => e.seq > since), nextSeq:list.length,
      sources:list.length ? [{ id:'cc:1', harness:'claude-code', agent:'mobile-qa', session:'abcd1234', subagent:'f00d', finished:false }] : [] };
  }
  if (url.pathname === '/api/events') {
    const list = url.searchParams.get('run') === 'beta' ? [] : fixtureEvents;
    result = { events:list.slice(Number(url.searchParams.get('since')) || 0), nextOffset:list.length };
  }
  if (!result) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(result));
});
await new Promise(r => server.listen(0,'127.0.0.1',r));
let browser;
try {
  browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox'] });
  // Cross the no-overflow -> overflow boundary with real polled events.
  // Earlier cards must not reflow when a scrollbar first becomes necessary.
  const layoutPage=await browser.newPage({viewport:{width:1920,height:1080}});
  const layoutEvents=[{type:'note',detail:JSON.stringify({agent:'developer',kind:'result',doing:'A completed card with stable dimensions.'}),
    ts:'2026-11-18T04:00:00Z',phase:'implement',runId:'alpha',_offset:0}];
  await layoutPage.route('**/api/transcript?*',r=>r.fulfill({json:{enabled:false,entries:[],nextSeq:0,sources:[]}}));
  await layoutPage.route('**/api/events?*',r=>{
    const since=Number(new URL(r.request().url()).searchParams.get('since'))||0;
    return r.fulfill({json:{events:layoutEvents.slice(since),nextOffset:layoutEvents.length}});
  });
  await layoutPage.goto(`http://127.0.0.1:${server.address().port}/`);
  await layoutPage.waitForSelector('#console .activity');
  const beforeOverflow=await layoutPage.locator('#console').evaluate(n=>({width:n.clientWidth,height:n.clientHeight,overflow:n.scrollHeight>n.clientHeight}));
  assert.equal(beforeOverflow.overflow,false);
  const firstCard=layoutPage.locator('#console .activity').first();
  const firstSize=await firstCard.boundingBox();
  for(let i=1;i<=20;i++)layoutEvents.push({...layoutEvents[0],_offset:i,
    detail:JSON.stringify({agent:'developer',kind:'result',doing:Array.from({length:84},(_,line)=>`Result ${i}, JSON evidence line ${line}`).join('\n')})});
  await layoutPage.waitForFunction(()=>document.querySelectorAll('#console .activity').length===21);
  assert.ok(await layoutPage.locator('#console').evaluate(n=>n.scrollHeight>n.clientHeight));
  assert.equal(await layoutPage.locator('#console').evaluate(n=>n.clientWidth),beforeOverflow.width,'The first scrollbar cannot change the text width');
  assert.equal(await layoutPage.locator('#console').evaluate(n=>n.clientHeight),beforeOverflow.height,'Growing counters cannot add a toolbar row and resize the terminal');
  assert.deepEqual(await firstCard.boundingBox().then(b=>({width:b.width,height:b.height})),{width:firstSize.width,height:firstSize.height},'Completed cards do not grow or shrink when overflow starts');
  await layoutPage.locator('#fullscreen').click();
  await layoutPage.waitForSelector('body.audience.office-view #stage');
  assert.ok(await layoutPage.locator('#audience-feed').isVisible(),'The team terminal stays beside the office');
  await layoutPage.getByRole('button',{name:'Ver mapa'}).click();
  await layoutPage.waitForFunction(()=>document.querySelector('#audience-mode').textContent.includes('En vivo'));
  const appendLive=(type,detail)=>layoutEvents.push({...layoutEvents[0],type,detail:JSON.stringify(detail),_offset:layoutEvents.length});
  appendLive('handoff',{targetAgent:'developer',artifacts:{acceptanceCriteria:['Implement keyboard support.']}});
  await layoutPage.waitForFunction(()=>document.querySelector('#audience-route').textContent==='Resolver delega a Developer');
  appendLive('agent-start',{agent:'developer',doing:'Building calculator'});
  await layoutPage.waitForFunction(()=>document.querySelector('#map-status-developer').textContent==='Trabajando');
  appendLive('jev-request',{agent:'web-qa',questions:{result:{instructions:'Do the observed keys work?'}}});
  appendLive('jev-response',{agent:'web-qa',answers:{result:{type:'choice',choice:'pass',confidence:.92}}});
  await layoutPage.waitForFunction(()=>document.querySelector('#map-active text').textContent==='Consulta');
  await layoutPage.waitForFunction(()=>document.querySelector('#map-active text').textContent==='Evaluación');
  assert.equal(await layoutPage.locator('#audience-route').textContent(),'Jev → Web QA');
  await layoutPage.close();
  const page = await browser.newPage({ viewport:{ width:1440,height:1000 } });
  const errors = [], remoteRequests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => { if (!req.url().startsWith('http://127.0.0.1:') && !req.url().startsWith('data:')) remoteRequests.push(req.url()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => document.querySelector('#console').textContent.includes('12 tests passed'));
  // Harness transcript: rendered like the terminal, patched in place as results arrive.
  await page.waitForFunction(() => document.querySelector('#console').textContent.includes('npx playwright test --project=mobile'));
  assert.match(await page.locator('#transcript-source').textContent(),/Live from Claude Code/);
  const mobileTool = page.locator('#console .t-tool[data-agent="mobile-qa"]');
  assert.match(await mobileTool.textContent(),/Bash\(npx playwright test --project=mobile\)/);
  assert.match(await mobileTool.textContent(),/running…/);
  assert.match(await page.locator('#console').textContent(),/Checking the 375px layout/);
  assert.match(await page.locator('#console').textContent(),/content not stored by Claude Code/);
  assert.match(await page.locator('#console').textContent(),/Delegation prompt/);
  assert.equal(await page.locator('#console img').count(),0,'Transcript text is never HTML');
  await page.waitForFunction(()=>document.querySelector('#office-actor-mobile-qa').getAttribute('aria-label').includes('Working'));
  assert.equal(await page.locator('#filter-mobile-qa .tab-count').textContent(),'5');
  await page.waitForFunction(() => /^text:.*Layout fits/.test(document.querySelector('#office-actor-mobile-qa').dataset.activity));
  const toolNode = await mobileTool.elementHandle();
  transcript.push({ id:'t-result', seq:transcript.length + 1, agent:'mobile-qa', harness:'claude-code', session:'abcd1234',
    kind:'result', callId:'c1', ts:new Date(Date.UTC(2026, 10, 18, 4, 1, 30)).toISOString(), lines:24, truncated:false,
    output:['3 passed', ...Array.from({ length:23 }, (_, i) => 'screenshot ' + i)].join('\n') });
  await page.waitForFunction(() => document.querySelector('#console .t-tool[data-agent="mobile-qa"]').textContent.includes('3 passed'));
  assert.ok(await toolNode.evaluate(n => n.isConnected),'Results patch the existing entry instead of rebuilding the stream');
  assert.doesNotMatch(await mobileTool.textContent(),/running…/);
  assert.match(await mobileTool.locator('.t-more').textContent(),/\+16 lines/);
  const toolPreview=mobileTool.locator('.t-pre');
  assert.ok(await toolPreview.evaluate(n=>n.getBoundingClientRect().height<=parseFloat(getComputedStyle(n).lineHeight)*8+1),'Long harness output really clips to eight lines');
  assert.equal(await toolPreview.evaluate(n=>getComputedStyle(n).overflowY),'hidden','Generic pre styles must not disable the preview');
  const terminalWidth=await page.locator('#console').evaluate(n=>n.clientWidth);
  assert.equal(await page.locator('#console').evaluate(n=>getComputedStyle(n).scrollbarGutter),'stable');
  assert.equal(await page.locator('#console').evaluate(n=>getComputedStyle(n).overflowY),'scroll','The scrollbar track is always reserved');
  assert.equal(await page.locator('#sound').textContent(),'Sound off');
  assert.match(await page.locator('#harness').textContent(),/OpenCode · astack 0\.1\.4/);
  await page.waitForFunction(() => document.querySelector('#office-actor-developer').dataset.activity.includes('12 tests passed'));
  assert.match(await page.locator('#office-actor-developer').getAttribute('data-activity'),/^result:/);
  // One screen: office and terminal side by side, no page scroll.
  assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),'Desktop layout fits the window');
  const officeBox = await page.locator('#office-viewport').boundingBox(), terminalBox = await page.locator('#console').boundingBox();
  assert.ok(terminalBox.x > officeBox.x + officeBox.width - 1,'The agent terminal sits to the right of the office');
  await page.waitForFunction(()=>document.querySelector('.office-scene-snapshot')?.complete);
  await page.evaluate(()=>{
    const c=document.querySelector('#office-scene');
    const pixel=()=>Array.from(c.getContext('2d').getImageData(Math.round(c.width*780/1180),Math.round(c.height*550/680),1,1).data).join(',');
    window.floorPixel=pixel();
    c.width=c.width; // Emulate a discarded canvas backing store.
  });
  assert.ok(await page.locator('.office-scene-snapshot').evaluate(n=>n.complete && n.naturalWidth>0),'The decoded office stays visible if its backing canvas is discarded');
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')));
  await page.waitForFunction(()=>{
    const c=document.querySelector('#office-scene');
    return Array.from(c.getContext('2d').getImageData(Math.round(c.width*780/1180),Math.round(c.height*550/680),1,1).data).join(',')===window.floorPixel;
  });
  const routing = await page.locator('#models').textContent();
  assert.match(routing,/observed\/coordinator/); assert.match(routing,/max/);
  assert.match(await page.locator('#filter-resolver').getAttribute('title'),/observed\/coordinator · effort max/);
  assert.equal(await page.locator('#office-actor-design-qa').getAttribute('data-status'),'blocked');
  assert.match(await page.locator('#office-actor-web-qa').getAttribute('aria-label'),/No telemetry/);
  assert.match(await page.locator('#log').textContent(),/Resolver → Design QA/);
  assert.match(await page.locator('#console').textContent(),/Report evidence · timestamp is report receipt/);
  assert.ok((await page.locator('#console').textContent()).includes(longCommand));
  assert.equal(await page.locator('#console img').count(),0,'Untrusted notes are text');
  await page.locator('#filter-developer').click();
  assert.equal(await page.locator('#console .activity:not([data-agent="developer"])').count(),0);
  assert.match(await page.locator('#console .t-thought').first().textContent(),/keyboard handling separate/);
  assert.equal(await page.locator('#console .t-command .command-text').first().textContent(),longCommand);
  await page.locator('#kind').selectOption('thought');
  assert.equal(await page.locator('#console .activity').count(),1);
  await page.locator('#search').fill('never-matches');
  // Search is debounced so large transcripts don't rebuild on every keystroke.
  await page.waitForFunction(() => /No matching activity/.test(document.querySelector('#console').textContent));
  await page.locator('#search').fill('');
  await page.waitForFunction(() => !/No matching activity/.test(document.querySelector('#console').textContent));
  await page.locator('#kind').selectOption('');
  await page.locator('#filter-all').click();
  await page.locator('#metadata').click();
  const details = page.locator('#console details').first();
  await details.locator('summary').click();
  await page.waitForFunction(() => document.querySelector('#console details').open);
  // A heartbeat must not destroy expansion state or recreate the entire stream.
  await details.evaluate(n => { n.dataset.heartbeat = 'preserved'; });
  await page.waitForResponse(r => r.url().includes('/api/events?') && r.status() === 200);
  assert.equal(await details.getAttribute('data-heartbeat'),'preserved');
  assert.ok(await details.evaluate(n => n.open));
  await page.evaluate(()=>{
    window.idleCardMutations=0;
    window.idleCardObserver=new MutationObserver(records=>window.idleCardMutations+=records.length);
    for(const id of ['console','log','transcript-source','questmap','agent-filter'])
      window.idleCardObserver.observe(document.getElementById(id),{childList:true,subtree:true,characterData:true});
  });
  await page.waitForResponse(r=>r.url().includes('/api/events?') && r.status()===200);
  await page.waitForResponse(r=>r.url().includes('/api/events?') && r.status()===200);
  assert.equal(await page.evaluate(()=>{window.idleCardObserver.disconnect();return window.idleCardMutations;}),0,'Idle polling must not rewrite card text, tabs or the phase strip');
  const heldInteraction=await page.locator('#log .interaction-entry').first().elementHandle();
  const stableToolHeight=(await mobileTool.boundingBox()).height;
  note('developer','result',Array.from({length:20},(_,i)=>'output preview line '+i).join('\n'));
  await page.waitForFunction(()=>document.querySelector('#console').textContent.includes('output preview line 19'));
  assert.ok(await heldInteraction.evaluate(n=>n.isConnected),'Incoming activity preserves existing interaction cards instead of flashing the whole panel');
  const reportedOutput = page.locator('#console .t-result').filter({hasText:'output preview line 19'}).locator('.t-clamp');
  assert.equal(await page.locator('#console').evaluate(n=>n.clientWidth),terminalWidth,'Incoming entries do not narrow the terminal when overflow begins');
  assert.ok(Math.abs((await mobileTool.boundingBox()).height-stableToolHeight)<1,'Completed cards keep their height when unrelated entries arrive');
  assert.ok(await reportedOutput.evaluate(n=>n.getBoundingClientRect().height<n.scrollHeight),'Reported output previews eight lines');
  await page.locator('#expand').click();
  assert.ok(await reportedOutput.evaluate(n=>n.getBoundingClientRect().height>=n.scrollHeight-1),'Expand output also expands agent-reported results');
  await page.locator('#expand').click();
  for (let i = 0; i < 18; i++) note('developer','command','test iteration ' + i);
  await page.waitForFunction(() => document.querySelector('#console').textContent.includes('test iteration 17'));
  await page.locator('#follow').click();
  await page.locator('#console').evaluate(n => { n.scrollTop=Math.max(0,n.scrollTop-100);n.dispatchEvent(new Event('scroll')); });
  assert.equal(await page.locator('#follow').getAttribute('aria-pressed'),'true','Programmatic layout scroll does not switch the reader to held mode');
  await page.locator('#follow').click();
  await page.locator('#console').hover();
  await page.mouse.wheel(0,-500);
  await page.waitForFunction(()=>document.querySelector('#follow').getAttribute('aria-pressed')==='false');
  const oldScroll = await page.locator('#console').evaluate(n => n.scrollTop);
  assert.equal(await page.locator('#follow').getAttribute('aria-pressed'),'false');
  note('developer','result','Arrived while reading earlier activity.');
  await page.waitForFunction(() => document.querySelector('#console').textContent.includes('Arrived while reading'));
  assert.ok(Math.abs(await page.locator('#console').evaluate(n => n.scrollTop) - oldScroll) < 3,'No forced scroll while reading');
  assert.ok(await details.evaluate(n => n.open),'Expanded event survives incoming notes');
  await page.locator('#follow').click();
  assert.ok(await page.locator('#console').evaluate(n => n.scrollHeight-n.scrollTop-n.clientHeight < 3));
  await page.waitForFunction(() => document.querySelector('#office-actor-developer').dataset.pose === 'drive');
  assert.equal(await page.locator('.office-desk-hit').count(),7,'Every role has a physical desk');
  assert.equal(await page.locator('.office-actor-hit').count(),7,'Every role is selectable on the floor');
  await page.locator('#pause').click();
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'),'true');
  await page.locator('#pause').click();
  await page.locator('#search').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'),'false','Space in a search field is not a shortcut');
  await page.locator('#search').fill('');
  // Select a real desk, then navigate on the floor. No run events are emitted.
  const beforeInteraction=fixtureEvents.length;
  await page.locator('#office-actor-developer').click();
  const clickFloor=async(x,y)=>{
    await page.locator('#office-canvas').scrollIntoViewIfNeeded();
    const box=await page.locator('#office-canvas').boundingBox();
    await page.mouse.click(box.x+x*box.width/1180,box.y+y*box.height/680);
  };
  await clickFloor(780,340);
  await page.waitForFunction(()=>document.querySelector('#office-actor-developer').dataset.pose==='walk');
  // Inspect every animation frame for furniture intersection and actor overlap.
  await page.evaluate(()=>{
    window.officeCollisionErrors=[];
    window.sampleOffice=()=>{
      const nodes=[...document.querySelectorAll('.office-actor-hit')];
      const positions=nodes.map(n=>({id:n.id,x:+n.dataset.x,y:+n.dataset.y}));
      for(const p of positions)if(!window.AgentOffice.walkable(p))window.officeCollisionErrors.push('furniture:'+p.id);
      for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++)
        if(Math.hypot(positions[i].x-positions[j].x,positions[i].y-positions[j].y)<29)
          window.officeCollisionErrors.push('actors:'+positions[i].id+':'+positions[j].id);
      window.officeSampler=requestAnimationFrame(window.sampleOffice);
    };
    window.sampleOffice();
  });
  await page.waitForFunction(()=>Math.abs(+document.querySelector('#office-actor-developer').dataset.x-780)<1 &&
    Math.abs(+document.querySelector('#office-actor-developer').dataset.y-340)<1 &&
    document.querySelector('#office-actor-developer').dataset.pose==='idle',null,{timeout:20000});
  assert.equal(await page.locator('#office-actor-developer').getAttribute('data-pose'),'idle');
  await page.locator('#office-desk-developer').click(); // clicking your own desk walks you home
  await page.waitForFunction(()=>document.querySelector('#office-actor-developer').dataset.pose==='drive',null,{timeout:20000});
  // A desk visit routes around furniture, exchanges bubbles, then returns home.
  await page.locator('#office-desk-designer').click();
  await page.waitForFunction(()=>document.querySelector('#office-canvas').dataset.visit==='chat',null,{timeout:20000});
  assert.match(await page.locator('#office-hint').textContent(),/conversation at the desk · visual interaction/);
  assert.ok(await page.locator('.speech[data-agent="developer"]').count());
  assert.ok(await page.locator('.speech[data-agent="designer"]').count());
  assert.ok(await page.evaluate(() => {
    const a=document.querySelector('.speech[data-agent="developer"]').getBoundingClientRect();
    const b=document.querySelector('.speech[data-agent="designer"]').getBoundingClientRect();
    return a.right <= b.left || b.right <= a.left;
  }),'Conversation bubbles must not overlap');
  await page.waitForFunction(()=>!document.querySelector('#office-canvas').dataset.visit,null,{timeout:20000});
  assert.equal(await page.locator('#office-actor-developer').getAttribute('data-x'),'180.00','Sender returns to their own desk');
  assert.equal(await page.locator('#office-actor-developer').getAttribute('data-y'),'435.00');
  // Pausing freezes spatial movement, not just sprite pose.
  await clickFloor(1000,548); // the coffee corner
  await page.waitForFunction(()=>+document.querySelector('#office-actor-developer').dataset.x>210);
  await page.locator('#pause').click();
  const pausedPosition=await page.locator('#office-actor-developer').getAttribute('data-x');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.locator('#office-actor-developer').getAttribute('data-x'),pausedPosition);
  await page.locator('#pause').click();
  await page.locator('#office-all-home').click();
  await page.waitForFunction(()=>!document.querySelector('#office-canvas').dataset.moving,null,{timeout:20000});
  assert.equal(fixtureEvents.length,beforeInteraction,'Office controls never emit fake run telemetry');
  const collisions=await page.evaluate(()=>{cancelAnimationFrame(window.officeSampler);return window.officeCollisionErrors;});
  assert.deepEqual(collisions,[],'Characters never walk through furniture or each other');
  // A request paper travels to Jev. It waits for a real response event, then
  // returns to the requester without making either agent walk.
  add('jev-request', { agent:'designer', questions:{ accessibility:{ instructions:'Is the calculator keyboard accessible?' } } });
  await page.waitForSelector('.office-paper[data-phase="request"]');
  const sheet=page.locator('.office-paper');
  const departure=await sheet.getAttribute('style');
  await page.waitForFunction(start=>document.querySelector('.office-paper')?.getAttribute('style')!==start,departure);
  await page.waitForSelector('.office-paper[data-phase="waiting"]');
  assert.equal(await page.locator('#office-actor-jev').getAttribute('data-x'),'950.00','Jev stays at the QA desk');
  assert.equal(await page.locator('#office-actor-designer').getAttribute('data-x'),'400.00','The requester stays at their desk');
  await page.waitForResponse(r=>r.url().includes('/api/events?')&&r.status()===200);
  assert.equal(await sheet.getAttribute('data-phase'),'waiting','The sheet cannot return before a recorded response');
  await page.locator('#pause').click();
  const heldSheet=await sheet.getAttribute('style');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await sheet.getAttribute('style'),heldSheet,'Pause holds request documents too');
  await page.locator('#pause').click();
  add('jev-response',{model:'jev-fixture',answers:{arithmetic:{type:'choice',choice:'pass',confidence:.93},recovery:{type:'noul',noul:.97}}});
  await page.waitForSelector('.office-paper.response[data-phase="response"]');
  await page.waitForSelector('.office-paper[data-phase="delivered"]');
  assert.ok(await page.locator('.speech.reply[data-agent="designer"]').count(),'The response is delivered to its requester');
  await page.waitForSelector('.office-paper',{state:'detached'});
  await page.locator('#filter-jev').click();
  await page.waitForFunction(()=>document.querySelector('#console').textContent.includes('confidence 0.93'));
  assert.match(await page.locator('#console .t-result .entry-body').textContent(),/arithmetic: pass · confidence 0.93/,'Jev confidence is readable without expanding raw JSON');
  assert.match(await page.locator('#console .t-result details pre').textContent(),/"answers"/,'The original Jev response remains available in Details');
  await page.locator('#filter-developer').click();
  note('developer','thought','A real decision summary should be spoken in the scene as well as logged.');
  await page.waitForFunction(() => document.querySelector('.speech[data-agent="developer"]')?.textContent.includes('real decision summary'));
  await page.setViewportSize({ width:375,height:812 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'No mobile horizontal overflow');
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.locator('#office-tour').click();
  await page.waitForFunction(()=>document.querySelector('.speech.reply')?.textContent.includes('Office tour'));
  assert.equal(await page.locator('#office-canvas').getAttribute('data-moving'),'','Reduced motion shows conversations without walking');
  add('jev-request',{agent:'developer',questions:{arithmetic:{instructions:'Check the observed arithmetic.'}}});
  await page.waitForSelector('.office-paper[data-phase="waiting"]');
  add('jev-response',{answers:{arithmetic:{type:'choice',choice:'pass',confidence:.93}}});
  await page.waitForSelector('.office-paper[data-phase="delivered"]');
  assert.equal(await page.locator('.office-paper[data-phase="response"]').count(),0,'Reduced motion returns the paper without flight');
  await page.locator('#zoom-in').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Zoom is contained inside the office viewport');
  await page.locator('#runpick').selectOption('beta');
  await page.waitForFunction(() => document.querySelector('#change').textContent === 'A different run');
  assert.equal(await page.locator('#console .activity').count(),0,'Switching runs discards the previous transcript');
  assert.match(await page.locator('#office-actor-developer').getAttribute('aria-label'),/No telemetry/);
  assert.equal(await page.locator('#clock').textContent(),'--:--');
  // Presentation rehearsal must stay isolated from the real run and APIs.
  await page.setViewportSize({width:1920,height:1080});
  const realEventCount = fixtureEvents.length;
  await page.locator('#rehearsal').click();
  assert.match(await page.locator('#rehearsal-caption').textContent(),/1\/9/);
  assert.match(await page.locator('#transcript-source').textContent(),/Scripted calculator rehearsal/);
  assert.equal(await page.locator('#runpick').isDisabled(),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight),'Full HD presentation has no page overflow');
  assert.ok(await page.locator('#fullscreen').evaluate(n=>n.getBoundingClientRect().right<=innerWidth),'Fullscreen control remains on screen');
  const initialFont = await page.locator('#console').evaluate(n=>parseFloat(getComputedStyle(n).fontSize));
  await page.locator('#font-larger').click();
  assert.ok(await page.locator('#console').evaluate(n=>parseFloat(getComputedStyle(n).fontSize))>initialFont,'Terminal type can be enlarged for projection');
  await page.locator('#font-smaller').click();
  assert.match(await page.locator('#focus-body').textContent(),/four operations/,'Readable inspector carries the full latest public decision');
  await page.locator('#pause').click();
  await page.locator('#rehearsal-next').click();
  assert.match(await page.locator('#rehearsal-caption').textContent(),/1\/9/,'Pause also holds the rehearsal');
  await page.locator('#pause').click();
  for (let i=0;i<3;i++) await page.locator('#rehearsal-next').click();
  assert.match(await page.locator('#log').textContent(),/Web QA → Jev/);
  await page.locator('#rehearsal-next').click();
  assert.match(await page.locator('#console').textContent(),/BLOCKING/);
  assert.match(await page.locator('#log').textContent(),/Jev → Web QA/);
  await page.locator('#fullscreen').click();
  await page.waitForSelector('body.audience');
  assert.equal(await page.locator('#audience-feed').isVisible(),true);
  assert.equal(await page.locator('#console').isVisible(),false);
  assert.ok(Number(await page.locator('#sent-count').textContent())>0,'Resolver shows actual delegations');
  assert.ok(Number(await page.locator('#report-count').textContent())>0,'Resolver counts received reports');
  assert.ok(await page.locator('#stage').isVisible(),'Fullscreen opens on the office');
  await page.getByRole('button',{name:'Ver mapa'}).click();
  await page.waitForSelector('#map-active path[marker-end]');
  const lastExchange=await page.locator('#map-position').textContent();
  await page.locator('#map-prev').click();
  assert.notEqual(await page.locator('#map-position').textContent(),lastExchange);
  assert.match(await page.locator('#audience-mode').textContent(),/Repaso/);
  await page.locator('#map-latest').click();
  assert.equal(await page.locator('#map-position').textContent(),lastExchange);
  await page.locator('#change-view').click();
  assert.ok(await page.locator('#stage').isVisible(),'Office remains available in presentation');
  await page.locator('#change-view').click();
  assert.ok(await page.locator('#workflow-map').isVisible());
  assert.equal(await page.locator('#vault').isVisible(),false);
  await page.locator('#fullscreen').click();
  await page.waitForSelector('#console',{state:'visible'});
  for (let i=0;i<4;i++) await page.locator('#rehearsal-next').click();
  assert.match(await page.locator('#rehearsal-caption').textContent(),/9\/9/);
  assert.equal(await page.locator('#rehearsal-next').isDisabled(),true);
  assert.match(await page.locator('#phase').textContent(),/awaiting merge/);
  await page.locator('#filter-jev').click();
  assert.match(await page.locator('#console').textContent(),/7.2:1/);
  assert.equal(await page.locator('#console .activity:not([data-agent="jev"])').count(),0);
  await page.setViewportSize({width:375,height:812});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Rehearsal controls fit mobile');
  await page.locator('#rehearsal-restart').click();
  assert.match(await page.locator('#rehearsal-caption').textContent(),/1\/9/);
  assert.equal(await page.locator('#rehearsal-next').isDisabled(),false);
  await page.locator('#rehearsal-exit').click();
  await page.waitForFunction(()=>document.querySelector('#change').textContent==='A different run');
  assert.equal(await page.locator('#console .activity').count(),0,'Leaving rehearsal restores real telemetry without scripted entries');
  assert.match(await page.locator('#office-hint').textContent(),/Select a teammate/,'Reset clears the last scripted movement hint');
  assert.equal(fixtureEvents.length,realEventCount,'Rehearsal never writes run telemetry');
  // The Board rehearsal stages drafting and Jev's two legs separately.
  await page.setViewportSize({width:1920,height:1080});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#board-rehearsal').click();
  await page.waitForSelector('.board-person.writing');
  assert.match(await page.locator('#board-origin').textContent(),/ENSAYO/);
  assert.equal(await page.locator('#board-posts .board-post').count(),0,'Drafting precedes publication');
  await page.locator('#pause').click();
  await page.waitForTimeout(1700);
  assert.equal(await page.locator('#board-posts .board-post').count(),0,'Pause holds the draft');
  await page.locator('#pause').click();
  await page.waitForSelector('#board-post-1');
  await page.locator('#rehearsal-next').click();
  assert.equal(await page.locator('#board-person-designer').getAttribute('data-state'),'writing');
  await page.waitForSelector('#board-post-2');
  for(let i=0;i<4;i++)await page.locator('#rehearsal-next').click();
  assert.match(await page.locator('#rehearsal-caption').textContent(),/6\/14/);
  assert.match(await page.locator('#jev-state').textContent(),/Web QA → Jev · esperando/);
  assert.equal(await page.locator('#jev-answer').textContent(),'','A request cannot invent an answer');
  await page.locator('#rehearsal-next').click();
  assert.match(await page.locator('#jev-state').textContent(),/Web QA ← Jev/);
  assert.match(await page.locator('#jev-answer').textContent(),/98%/);
  const beforeQaPost=await page.locator('#board-posts .board-post').count();
  assert.equal(beforeQaPost,5,'Jev returns to QA before any Board report');
  await page.locator('#rehearsal-next').click();
  assert.ok(await page.locator('#board-post-2').evaluate(n=>n.classList.contains('referenced')),'The report highlights the original design criterion');
  await page.waitForSelector('#board-post-6');
  assert.match(await page.locator('#board-post-6').textContent(),/Informe de Web QA · publica Resolver/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth),'Board fits Full HD');
  for(let i=0;i<6;i++)await page.locator('#rehearsal-next').click();
  await page.waitForSelector('#board-post-10');
  assert.equal(await page.locator('#rehearsal-next').isDisabled(),true);
  assert.match(await page.locator('#board-post-10').textContent(),/Design QA/);
  await page.locator('#board-post-10 .board-reference').click();
  assert.ok(await page.locator('#board-post-2').isVisible());
  await page.setViewportSize({width:375,height:812});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Board fits mobile');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#rehearsal-restart').click();
  assert.equal(await page.locator('#board-posts .board-post').count(),1,'Reduced motion publishes without staged drafting');
  await page.locator('#rehearsal-exit').click();
  await page.waitForFunction(()=>document.querySelector('#change').textContent==='A different run');
  assert.equal(await page.locator('#board-posts .board-post').count(),0,'Leaving rehearsal removes every scripted Board message');
  assert.equal(fixtureEvents.length,realEventCount,'Board rehearsal never writes run telemetry');
  assert.deepEqual(remoteRequests,[],'No external runtime network requests');
  assert.deepEqual(errors,[],'No browser errors');
  console.log('PASS watch UI: one-screen layout, telemetry, harness transcript terminal, in-place results, filters, full commands, provenance, verdicts, scroll, physical desks, click-to-walk, collision-free routes, desk visits, conversations, home, coffee, pause, reduced motion, zoom, mobile, run switching, isolated calculator rehearsal, Full HD, no fake events or external requests');
} finally {
  if (browser) await browser.close();
  server.close();
}
