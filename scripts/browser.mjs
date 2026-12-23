import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright-core';
import { findChrome } from './chrome.mjs';
import { serveBuild } from './render.mjs';
import { checkSite } from './smoke.mjs';
import config from '../astro.config.mjs';
import { puzzle, puzzleWeek } from '../src/scripts/wires.ts';

let server, browser, baseURL;
before(async () => {
  server = await serveBuild();
  baseURL = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ executablePath: findChrome(), args: ['--mute-audio'] });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function visit(t, path = '/', width = 1280, height = 800, hasTouch = false) {
  const page = await browser.newPage({ baseURL, hasTouch, viewport: {width, height}, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6000);
  await page.route('**/*', route => route.request().url().startsWith(baseURL + '/') ? route.continue() : route.abort());
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(path);
  return page;
}

test('the production build passes the same checks as the public release', async t => {
  const page = await visit(t);
  const initial = await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
    return entries.filter(e => new URL(e.name).origin === location.origin)
      .map(({ name, decodedBodySize }) => ({ name, decodedBodySize }));
  });
  assert.ok(!initial.some(e => e.name.includes('/radio/')), 'Music should load only on demand');
  console.log('Office before interaction, uncompressed bytes:', initial.reduce((total, e) => total + e.decodedBodySize, 0));
  await assert.rejects(checkSite(page, 'stale-release'), /serving a different build/);
  await checkSite(page);
});

test('optional counts exclude user data, repeat actions, local previews and privacy opt-outs', async t => {
  const page = await visit(t);
  const counts = [];
  await page.route('https://*.goatcounter.com/**', route => {
    const request = route.request();
    counts.push([Object.fromEntries(new URL(request.url()).searchParams), request.headers().referer]);
    return route.abort();
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { value: false });
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: location.search === '?gpc' });
    Object.defineProperty(navigator, 'doNotTrack', { value: location.search === '?dnt' ? '1' : null });
  });
  // Simulate an enabled build on this isolated server. No traffic can reach a provider.
  await page.route(baseURL + '/**', async route => {
    const {pathname, search} = new URL(route.request().url());
    if (!pathname.endsWith('/')) return route.continue();
    const response = await route.fetch();
    const origin = search === '?preview' ? 'https://example.org' : baseURL;
    const tag = `<meta name="goatcounter" content="test" data-origin="${origin}" data-path="${pathname}">`;
    const body = (await response.text()).replace(/<meta name="goatcounter"[^>]*>/, '')
      .replace('</head>', tag + '</head>');
    await route.fulfill({response, body});
  });
  for (const setting of ['preview', 'gpc', 'dnt']) {
    await page.goto('/?' + setting + '#homelab');
    await page.waitForSelector('#office[data-room=homelab]');
  }
  assert.deepEqual(counts, []);
  await page.goto('/?q=secret#window/dusk-rain-1', { referer: 'https://example.org/private?token=secret' });
  await page.waitForSelector('#window[open]');
  await page.keyboard.press('Escape');
  for (let i = 0; i < 2; i++) {
    await page.click('[data-go=homelab]');
    await page.click('[data-go=studio]');
  }
  await page.click('.latest');
  await page.waitForSelector('#reading-title');
  await page.keyboard.press('Escape');
  const music = page.waitForRequest('https://test.goatcounter.com/count?p=radio-play*');
  await page.click('.controls [data-play]');
  await music;
  await page.click('.controls [data-play]');
  await page.click('.site-header [href="/resume/"]');
  await page.waitForSelector('main .resume');
  const pdf = page.waitForRequest('https://test.goatcounter.com/count?p=resume-pdf*');
  await page.click('main a[download]');
  await pdf;
  assert.deepEqual(counts.map(([params]) => params), [
    {p: '/', r: 'https://example.org'},
    {p: 'homelab', e: '1'}, {p: 'notebook', e: '1'}, {p: 'radio-play', e: '1'},
    {p: '/resume/'}, {p: 'resume-pdf', e: '1'},
  ]);
  assert.ok(counts.every(([, referer]) => !referer || referer === baseURL + '/'));
});

test('search ranks destinations first and Enter opens the displayed match', async t => {
  const page = await visit(t);
  await page.keyboard.press('/');
  await page.fill('#lookup', 'zz-no-match');
  await page.waitForSelector('#no-results');
  assert.equal(await page.locator('.matches a:visible').count(), 0);
  for (const [query, result] of [
    ['GitHub', 'GitHub'], ['LinkedIn', 'Say hi on LinkedIn'], ['resume', 'Résumé'],
    ['MS-01', 'Inside the MS-01'], ['desk', 'Desktop'], ['radio', 'Room radio'],
  ]) {
    await page.fill('#lookup', query);
    assert.equal(await page.locator('.matches a:visible span').first().textContent(), result);
  }
  await page.keyboard.press('Enter');
  await page.waitForSelector('#radio[open]');
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await page.click('[data-kind=Writing]');
  await page.fill('#lookup', 'kindness');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/writing/the-kindness-paradox/');
  await page.waitForSelector('main .essay');
});

test('a peer can find the role, team stories and technical work by topic', async t => {
  const page = await visit(t);
  const title = 'Software Engineering Manager';
  assert.match(await page.title(), /Kyle Seneker.*Software Engineering Manager/);
  assert.equal(await page.textContent('.hello [href="#work"]'), title.toLowerCase());
  await page.click('.hello [href="#work"]');
  assert.equal(await page.textContent('#work-title'), title);
  await page.click('#work .cv a[href="/resume/"]');
  await page.waitForSelector('main .resume');
  assert.ok((await page.textContent('main .headline.no-print')).includes(title));
  await page.keyboard.press('/');
  for (const [query, path] of [
    ['sre incident', '/writing/evolving-the-weekly-production-review/'],
    ['promotion', '/writing/your-best-engineers-dont-ship-features/'],
    ['feedback', '/writing/the-kindness-paradox/'],
    ['gitops', '/projects/#arrchitect'],
    ['ring buffer', '/projects/#tinybpf'],
    ['Jellyfin', '/projects/#arrchitect'],
    ['white space', '/writing/the-disconnect-point-architecting/'],
  ]) {
    await page.fill('#lookup', query);
    assert.equal(await page.locator('.matches a:visible').first().getAttribute('href'), path);
  }
});

test('dismissing search keeps the current activity and nested panels use one history entry', async t => {
  const page = await visit(t, '/#homelab');
  await page.click('#lab-intro a[href="#lab"]');
  await page.keyboard.press('Control+k');
  await page.waitForSelector('#lookup:focus');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#lab[open]');
  await page.click('#lab [data-open=ms01]');
  await page.waitForURL('**/#ms01');
  await page.click('#ms01 .close');
  await page.waitForURL('**/#homelab');
  await page.goForward();
  await page.waitForSelector('#ms01[open]');
});

test('closing Latest consumes one room entry and preserves external deep links', async t => {
  const page = await visit(t, '/about/');
  await page.click('[data-return]');
  await page.click('.latest');
  await page.waitForSelector('#reading-title');
  await page.click('#writing .close');
  await page.waitForURL(baseURL + '/');
  await page.goBack();
  await page.waitForSelector('main .view');
  assert.equal(page.url(), baseURL + '/about/');
  await page.goto('/#writing/the-kindness-paradox');
  await page.waitForSelector('#reading-title');
  await page.keyboard.press('Escape');
  await page.waitForURL(baseURL + '/');
});

test('inline links have word boundaries in the rendered copy', async t => {
  const page = await visit(t);
  for (const path of ['/', '/about/', '/writing/', '/projects/', '/resume/']) {
    if (path !== '/') await page.goto(path);
    for (const text of await page.locator('main p:has(a)').evaluateAll(ps => ps.map(p => p.innerHTML))) {
      assert.doesNotMatch(text, /[\p{L}\p{N}]<a |<\/a>[\p{L}\p{N}]/u, path + ' ' + text);
    }
  }
});

test('About links open in the right rooms and close without a stale bookmark', async t => {
  const page = await visit(t, '/about/', 390, 844);
  await page.click('main [href="/#shelf/road"]');
  await page.click('[data-book=camp]');
  await page.waitForURL('**/#shelf/camp');
  await page.click('#shelf .close');
  await page.waitForURL(baseURL + '/');
  await page.click('.site-header [href="/about/"]');
  await page.click('main [href="/#bench"]');
  await page.waitForSelector('#office[data-room=homelab] #bench[open]');
  await page.click('#bench .close');
  await page.waitForURL('**/#homelab');
});

test('room-specific search results switch rooms, including the goodbye ending', async t => {
  const page = await visit(t, '/#homelab', 390, 844);
  for (const target of ['computer', 'goodbye']) {
    await page.click('[data-go=homelab]');
    await page.click('[data-search-key]');
    await page.click('#explore [data-open=' + target + ']');
    await page.waitForSelector('#' + target + '[open]');
    assert.equal(await page.getAttribute('#office', 'data-room'), 'studio');
    if (target === 'computer') await page.keyboard.press('Escape');
    else for (let i=0; i<6; i++) await page.click('#goodbye .replies button:last-child');
    await page.waitForSelector('dialog[open]', {state:'detached'});
    assert.equal(page.url(), baseURL + '/');
  }
  await page.goto('/#log');
  await page.waitForSelector('#office[data-room=homelab] #log[open]');
  await page.click('#flip11');
  assert.equal(await page.getAttribute('#flip11','aria-pressed'), 'true');
});

test('keyboard visitors can bypass or explore the entire room', async t => {
  const page = await visit(t);
  await page.keyboard.press('Tab');
  await page.waitForSelector('#skip-room:focus');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.controls [data-play]:focus');
  for (const room of ['studio','homelab']) {
    await page.click('[data-go=' + room + ']');
    await page.focus('[data-go=homelab]');
    await page.keyboard.press('Tab');
    const spots = page.locator('.spot:visible');
    const count = await spots.count();
    assert.ok(count > 10);
    const seen = new Set();
    for (let i=0; i<count; i++) {
      seen.add(await page.getAttribute('.spot:focus', 'aria-label'));
      await page.keyboard.press('ArrowRight');
    }
    assert.equal(seen.size, count);
    await page.keyboard.press('Tab');
    await page.waitForSelector('.controls :focus');
    assert.equal(await page.getAttribute('#hints','aria-checked'), 'false');
    await page.click('#hints');
    assert.equal(await page.locator('.spot:visible .point').evaluateAll(dots => dots.filter(d => +getComputedStyle(d).opacity > 0).length), count);
    await page.click('#hints');
  }
});

test('petting both dogs and both cats across the rooms earns their stickers', async t => {
  const page = await visit(t);
  const pet = async (id, name) => {
    const button = page.getByRole('button', { name: 'Pet ' + name, exact: true });
    assert.equal(await button.getAttribute('data-object'), id);
    await button.click();
    assert.equal(await page.textContent('.reaction.visible strong'), name);
  };
  await pet('dog', 'Clover');
  await pet('pup', 'Molly');
  await page.waitForSelector('[data-sticker=dogs]:not(.locked)', { state: 'attached' });
  await pet('cat', 'Ellie');
  await pet('tabby', 'Laney');
  await page.click('[data-go=homelab]');
  await pet('box', 'Ellie');
  await page.waitForSelector('[data-sticker=cat]:not(.locked)', { state: 'attached' });
});

const deskDestinations = {
  trail: '#shelf[open] [data-book=camp][aria-pressed=true]',
  rocket: '#film[open]',
  photo: '#camera[open] #capsule[open]',
  core: '#log[open] #flip11',
  pager: '#writing[open] [data-slug=your-best-engineers-dont-ship-features]',
  probe: '#projects[open] [data-project=tinybpf]',
};

test('the desk invitation rotates at KC midnight and connects personal and engineering notes', async t => {
  const page = await visit(t, '/', 390, 844);
  await page.clock.setFixedTime(new Date('2026-12-01T05:59:59Z'));
  await page.reload();
  await page.waitForSelector('.brick-tree .fall');
  assert.equal(await page.isVisible('.holiday-wire'), false);
  const current = () => page.getAttribute('#notes [data-note]:visible','data-note');
  await page.click('[data-object=notes] .explore-cue span:visible');
  const first = await current();
  await page.clock.setFixedTime(new Date('2026-12-01T06:00:00Z'));
  await page.click('#notes .close');
  await page.click('#lighting');
  await page.waitForSelector('.holiday-wire');
  await page.waitForSelector('.brick-tree .winter');
  assert.equal(await page.locator('.brick-tree > g:visible').count(), 1);
  await page.click('[data-object=notes]');
  const next = await current();
  assert.notEqual(first, next);
  await page.click('#notes [data-turn="-1"]');
  assert.equal(await current(), first);
  await page.click('#notes [data-turn="1"]');
  assert.equal(await current(), next);
  const seen = new Set();
  for (const _ of Object.keys(deskDestinations)) {
    const note = await current();
    seen.add(note);
    await page.click('#notes [data-note]:visible a');
    await page.waitForSelector(deskDestinations[note]);
    await page.keyboard.press('Escape');
    await page.waitForURL(baseURL + '/');
    await page.click('[data-object=notes]');
    await page.click('#notes [data-turn="1"]');
  }
  assert.deepEqual(seen, new Set(Object.keys(deskDestinations)));
});

test('searching for the family portrait leads to the original five notes', async t => {
  const page = await visit(t);
  await page.keyboard.press('/');
  await page.fill('#lookup', 'family portrait');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#records[open] #dedication');
  assert.equal(await page.locator('#records [data-pad][aria-pressed=true]').count(), 5);
});

test('each note opens a usable activity and returns to the exact sheet and link', async t => {
  const page = await visit(t, '/', 568, 320, true);
  for (const [group, notes] of [['notes', Object.keys(deskDestinations)], ['bench-notes', ['ports','cat','stack']]]) {
    for (const note of notes) {
      await page.goto('/#' + group + '/' + note);
      const source = '[data-note=' + note + '] a';
      await page.tap(source);
      const back = page.locator('dialog[open] .panel-return');
      await back.waitFor();
      assert.equal(await back.getAttribute('data-from'), group);
      const panel = page.locator('dialog[open]');
      assert.equal(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), true, note);
      await back.tap();
      await page.waitForSelector(source + ':focus');
      await page.waitForURL('**/#' + group + '/' + note);
      await page.keyboard.press('Escape');
      await page.waitForURL(baseURL + (group === 'notes' ? '/' : '/#homelab'));
    }
  }
  await page.goto('/#projects/arrchitect');
  await page.waitForSelector('#back-folder');
  assert.equal(await page.isVisible('#projects .panel-return'), false);
});

test('local writing keeps its own canonical URL and the notebook links back into the lab', async t => {
  const page = await visit(t, '/writing/', 360, 780, true);
  await page.tap('main .posts [data-essay=cpu-6]');
  await page.waitForSelector('main .essay[data-slug=cpu-6]');
  assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), new URL('/writing/cpu-6/', config.site).href);
  assert.equal(await page.locator('main .essay .original').count(), 0);
  assert.equal(await page.locator('main .essay table').evaluate(el => el.getBoundingClientRect().right <= innerWidth), true);
  await page.tap('main .prose a[href="/#log"]');
  await page.waitForSelector('#log[open]');
  await page.tap('#log a[href="#writing/cpu-6"]');
  await page.waitForSelector('#reader article[data-slug=cpu-6]');
  assert.equal(await page.isVisible('#publication'), false);
  assert.equal(await page.locator('#writing .pages').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  assert.equal(await page.getAttribute('#reader a[href^="https://github.com/"]', 'target'), '_blank');
  const lab = page.locator('#reader .prose a[href="/#log"]');
  assert.equal(await lab.getAttribute('target'), null);
  await lab.tap();
  await page.waitForSelector('#log[open]');
  await page.tap('#flip11');
  assert.match(await page.textContent('#outcome'), /would explain/);
  await page.tap('#log a[href="#writing/cpu-6"]');
  await page.tap('#reader .afterword a[data-essay]');
  await page.waitForSelector('#publication[href*="substack.com/p/"]');
});

test('the notebook and archive keep a paragraph in view until the essay is finished', async t => {
  const slug = 'the-information-void';
  const page = await visit(t, '/#writing/' + slug, 390, 844);
  await page.waitForSelector('#reading-title');
  const pages = page.locator('#writing .pages');
  const block = await pages.evaluate(el => {
    el.scrollTop = 1300;
    return [...el.querySelectorAll('.prose > *')].find(p => p.getBoundingClientRect().bottom > el.getBoundingClientRect().top).textContent;
  });
  await page.click('#contents');
  await page.click('#writing [data-essay=' + slug + '] .continue');
  await page.waitForSelector('#reading-title');
  assert.equal(await pages.evaluate(el => el.scrollTop), 1300);
  await page.click('#archive');
  const check = text => page.waitForFunction(value => [...document.querySelectorAll('main .reading .prose > *')]
    .some(el => el.textContent === value && Math.abs(el.getBoundingClientRect().top - 32) < 3), text);
  await check(block);
  const later = await page.locator('main .reading .prose').evaluate(el => {
    window.scrollBy(0, 1000);
    return [...el.children].find(p => p.getBoundingClientRect().bottom > 32).textContent;
  });
  await page.keyboard.press('/');
  await page.fill('#lookup', 'Writing');
  await page.keyboard.press('Enter');
  await page.click('main .page [data-essay=' + slug + '] .continue');
  await check(later);
  await page.click('main .afterword a[href="/writing/"]');
  await page.waitForSelector('main .posts');
  assert.equal(await page.isVisible('main .posts .continue'), false);
});

test('the same next essay opens in place in the notebook and on the full page', async t => {
  const page = await visit(t, '/#writing/your-team-is-your-companys-immune');
  const slug = 'your-best-engineers-dont-ship-features';
  await page.click('#reader .afterword a[data-essay]');
  await page.waitForSelector('#reader [data-slug=' + slug + ']');
  assert.equal(page.url(), baseURL + '/#writing/' + slug);
  assert.equal(await page.getAttribute('#publication','href'), 'https://kseneker.substack.com/p/' + slug);
  await page.click('#archive');
  await page.waitForSelector('main .reading');
  await page.click('main .afterword a[data-essay]');
  await page.waitForSelector('main .reading [data-slug=the-kindness-paradox]');
});

test('the office story links to the real drafts and works by keyboard and touch', async t => {
  const page = await visit(t, '/about/', 390, 844, true);
  await page.tap('a[href="/projects/#this-site"]');
  await page.waitForSelector('#this-site:target');
  const draft = page.locator('#this-site figure:visible img');
  assert.match(await draft.getAttribute('src'), /study-v2/);
  await page.locator('#draft-0').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await draft.getAttribute('src'), /office-guide/);
  assert.match(await page.locator('#this-site figcaption:visible').textContent(), /28 pixels/);
  await page.tap('label[for=draft-2]');
  assert.equal(await draft.getAttribute('src'), '/office/office-ortho.webp');
  await page.click('#this-site a[href="/"]');
  await page.waitForSelector('#office[data-room=studio]');
});

test('a queued close cannot clear a newer link to the same panel', async t => {
  const page = await visit(t, '/#homelab');
  await page.click('[data-object=bench-notes]');
  const hash = await page.locator('#bench-notes[open]').evaluate(panel => {
    const closed = new Promise(resolve => panel.addEventListener('close', () => resolve(location.hash), {once: true}));
    panel.close();
    history.pushState(null, '', '#bench-notes/stack');
    return closed;
  });
  assert.equal(hash, '#bench-notes/stack');
});

test('workbench notes lead to the right hardware and respect a saved print', async t => {
  const page = await visit(t, '/#homelab');
  await page.evaluate(() => localStorage.setItem('kyle.print', 'rocket/Chili'));
  await page.reload();
  await page.click('[data-object=bench-notes]');
  await page.waitForSelector('#bench-notes[open]');
  await page.keyboard.press('Escape');
  await page.goto('/#bench-notes/stack');
  await page.waitForSelector('#bench-notes [data-note=stack]');
  await page.click('#bench-notes [data-turn="-1"]');
  await page.waitForURL('**/#bench-notes/ports');
  await page.click('[data-note=ports] a');
  await page.waitForSelector('#ms01[open] [data-info=rj45]');
  await page.click('#ms01 .close');
  await page.waitForURL('**/#homelab');
  await page.goto('/#bench-notes/cat');
  await page.click('[data-note=cat] a');
  await page.waitForSelector('#printer[open] [data-design=cat][aria-pressed=true]');
  assert.equal(await page.evaluate(() => localStorage.getItem('kyle.print')), 'rocket/Chili');
  await page.keyboard.press('Escape');
  await page.waitForURL('**/#homelab');
  await page.goto('/#bench-notes/stack');
  await page.click('[data-note=stack] a');
  await page.waitForSelector('#projects[open] [data-project=arrchitect]');
  assert.equal(await page.getAttribute('#office','data-room'), 'homelab');
});

test('daily progress survives free play, another day and a reload', async t => {
  const page = await visit(t, '/', 390, 844);
  const stamp = puzzleWeek(new Date()).at(-1);
  const { solution } = puzzle(Number(stamp.replaceAll('-', '')));
  await page.evaluate(data => localStorage.setItem('kyle.power-lines', JSON.stringify(data)), {week: {[stamp]: {board: solution, solved: true}}});
  await page.goto('/#wires');
  await page.reload();
  await page.waitForSelector('#wires.solved');
  assert.equal(await page.textContent('#week-count'), '1 / 7 lit');
  await page.click('.puzzle-week button:first-child');
  await page.click('.board button:first-child');
  const saved = await page.getAttribute('.board button:first-child','aria-label');
  await page.click('#another');
  await page.click('.board button:first-child');
  await page.reload();
  await page.waitForSelector('#wires.solved');
  await page.click('.puzzle-week button:first-child');
  assert.equal(await page.getAttribute('.board button:first-child','aria-label'), saved);
});

test('a returning visitor can find a delivered postcard with hints off', async t => {
  const page = await visit(t, '/', 390, 844);
  await page.evaluate(() => localStorage.setItem('kyle.postcard', JSON.stringify({
    day: 'Dec 1, 2025', index: 0, light: 'day', message: 'See you tomorrow',
  })));
  await page.reload();
  await page.waitForSelector('.mail .explore-cue');
  assert.equal(await page.locator('.explore-cue:visible').count(), 1);
  await page.click('.mail .explore-cue span');
  await page.click('#collect');
  await page.waitForSelector('#print[aria-label*="See you tomorrow"]');
});

test('project previews work in the office and on the full page', async t => {
  for (const [path, width] of [['/#projects/arrchitect', 1280], ['/projects/', 390]]) {
    const page = await visit(t, path, width, 844);
    async function reveal(repo) {
      if (path.startsWith('/#') && repo !== 'arrchitect') {
        await page.click('#back-folder');
        await page.click('#folder [href="#projects/' + repo + '"]');
      }
      const card = page.locator('main [data-project=' + repo + ']');
      await card.locator('summary').click();
      return card.locator('[data-demo]');
    }
    const apps = await reveal('arrchitect');
    await apps.locator('button').click();
    await apps.locator('[data-links="0"]').waitFor();
    await apps.locator('[data-links="2"]').waitFor();
    const probe = await reveal('tinybpf');
    for (let i=0; i<4; i++) await probe.locator('button').click();
    assert.match(await probe.innerText(), /exec by pid/);
    const lab = await reveal('homelab');
    await lab.locator('button').click();
    assert.equal(await lab.locator('button').getAttribute('aria-pressed'), 'false');
    const editor = await reveal('goedit');
    await editor.locator('textarea').fill('fish / hike');
    await page.keyboard.press('Escape');
    await page.keyboard.type(':wq');
    await page.keyboard.press('Enter');
    await editor.locator('[data-reopen]').click();
    assert.equal(await editor.locator('textarea').inputValue(), 'fish / hike');
    assert.equal(await page.locator('body').evaluate(el => el.scrollWidth <= innerWidth), true);
  }
});

test('a project story and laptop share unfinished work and the return to the desktop', async t => {
  const page = await visit(t, '/', 390, 844, true);
  await page.tap('[data-object=computer]');
  await page.tap('#computer [data-open=projects]');
  await page.tap('#folder a[href="#projects/goedit"]');
  await page.tap('#projects [data-project=goedit] summary');
  await page.fill('#projects textarea', 'Saturday hike');
  await page.tap('#projects a[href="/projects/#goedit"]');
  await page.waitForSelector('#goedit details[open] textarea');
  assert.equal(await page.inputValue('#goedit textarea'), 'Saturday hike');
  await page.fill('#goedit textarea', 'Go fishing instead');
  await page.tap('#goedit [data-save]');
  await page.goBack();
  await page.tap('#projects [data-reopen]');
  assert.equal(await page.inputValue('#projects textarea'), 'Go fishing instead');
  await page.tap('#back-folder');
  await page.tap('#projects .panel-return');
  await page.waitForSelector('#computer [data-open=projects]:focus');
  await page.keyboard.press('Escape');
  await page.waitForURL(baseURL + '/');
  await page.tap('.site-header [href="/projects/"]');
  await page.tap('#tinybpf summary');
  await page.tap('#tinybpf button');
  await page.tap('[data-return]');
  await page.tap('[data-object=macbook]');
  await page.tap('#folder a[href="#projects/tinybpf"]');
  await page.waitForSelector('#projects [data-demo=tinybpf] strong');
  assert.equal(await page.textContent('#projects [data-demo=tinybpf] strong'), 'LLVM IR');
  assert.equal(await page.isVisible('#projects .panel-return'), false);
});

test('project previews work while the room illustration is still loading', async t => {
  const page = await visit(t, '/about/');
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/office/office-ortho.webp', async route => {
    await pending;
    await route.continue();
  });
  try {
    await page.goto('/#projects/tinybpf', {waitUntil: 'domcontentloaded'});
    await page.click('#projects [data-project=tinybpf] summary');
    await page.click('#projects [data-demo=tinybpf] button');
    assert.equal(await page.textContent('#projects [data-demo=tinybpf] strong'), 'LLVM IR');
  } finally {
    release();
    await page.waitForLoadState('load');
  }
});
