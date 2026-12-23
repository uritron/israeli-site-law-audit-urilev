#!/usr/bin/env node
/* סריקה מלאה של אתר, לסביבות עם גישת רשת (Claude Code, Antigravity, Gemini CLI). קריאה בלבד.
   התקנה חד-פעמית (באישור המשתמש):  npm i --prefix ~/.a11y-tools playwright-core axe-core
   הרצה:  node site_audit.mjs https://site.co.il/ https://site.co.il/contact/ --out ./a11y-out [--mobile] [--chrome /path/to/chrome]
   לכל עמוד: סריקת page_audit.js, מנוע axe (כללי WCAG 2.0 A/AA; 2.1 ו-2.2 בנפרד), עץ הנגישות האמיתי של Chrome,
   ומעבר מקלדת אמיתי במקש Tab. לא שולח טפסים ולא לוחץ על כפתורים. */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const load = n => { for (const b of [process.cwd(), path.join(os.homedir(), '.a11y-tools'), here]) { try { return createRequire(path.join(b, 'x.js')).resolve(n); } catch {} } console.error(`חסרה חבילה: ${n}. להתקין: npm i --prefix ~/.a11y-tools playwright-core axe-core`); process.exit(2); };
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; }, flag = k => { const i = argv.indexOf(k); return i >= 0 && !!argv.splice(i, 1); };
const out = opt('--out') || './a11y-out', exe = opt('--chrome'), mobile = flag('--mobile'), urls = argv.filter(u => /^(https?|file):/.test(u));
if (!urls.length) { console.error('חסרה כתובת'); process.exit(2); }
const { chromium } = createRequire(import.meta.url)(load('playwright-core')), axeSrc = fs.readFileSync(load('axe-core/axe.min.js'), 'utf8'), pageSrc = fs.readFileSync(path.join(here, 'page_audit.js'), 'utf8');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(exe ? { executablePath: exe } : { channel: 'chrome' });
const ctx = await browser.newContext({ locale: 'he-IL', bypassCSP: true, viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 } });
const HE = { link: 'קישור', button: 'כפתור', heading: 'כותרת', textbox: 'שדה עריכה', searchbox: 'שדה חיפוש', checkbox: 'תיבת סימון', radio: 'לחצן בחירה', combobox: 'תיבה משולבת', image: 'תמונה', img: 'תמונה', navigation: 'אזור ניווט', main: 'אזור תוכן ראשי', banner: 'אזור כותרת עליונה', contentinfo: 'אזור כותרת תחתונה', list: 'רשימה', table: 'טבלה', dialog: 'חלון דו-שיח', Iframe: 'מסגרת', menuitem: 'פריט תפריט', tab: 'לשונית' };
const summary = [];
for (const url of urls) {
  const page = await ctx.newPage(); const rec = { url };
  try {
    const resp = await page.goto(url, { waitUntil: 'load', timeout: 60000 }); rec.status = resp?.status() ?? 0;
    await page.waitForTimeout(3000);
    if (/just a moment|attention required/i.test(await page.title()) || rec.status === 403) { rec.blocked = 'האתר חסם את הסריקה. לעבור לבדיקה בדפדפן של המשתמש. לא לעקוף.'; summary.push(rec); await page.close(); continue; }
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight && y < 30000; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
    await page.evaluate(pageSrc); rec.scan = await page.evaluate(() => A11Y.scan()); rec.simulated = await page.evaluate(() => A11Y.read(0, 2000)); rec.lists = await page.evaluate(() => A11Y.lists());
    await page.evaluate(axeSrc);
    const ax = tags => page.evaluate(t => axe.run(document, { runOnly: { type: 'tag', values: t }, resultTypes: ['violations', 'incomplete'] }).then(r => { const m = x => ({ id: x.id, impact: x.impact, tags: x.tags.filter(y => /^wcag\d{3,}/.test(y)), help: x.help, count: x.nodes.length, where: x.nodes.slice(0, 5).map(n => n.target.join(' ')) }); return { violations: r.violations.map(m), manual: r.incomplete.map(m) }; }), tags);
    rec.axe20 = await ax(['wcag2a', 'wcag2aa']); rec.axeRecommended = (await ax(['wcag21a', 'wcag21aa', 'wcag22aa'])).violations;
    // עץ הנגישות של Chrome: אותו מידע שהדפדפן מוסר לקורא מסך
    const cdp = await ctx.newCDPSession(page); const { nodes } = await cdp.send('Accessibility.getFullAXTree'); const by = new Map(nodes.map(n => [n.nodeId, n])), lines = [];
    const go = n => { if (!n) return; const r = n.role?.value, nm = (n.name?.value || '').trim(); if (!n.ignored) { const p = Object.fromEntries((n.properties || []).map(x => [x.name, x.value.value])); if (r === 'StaticText') { if (nm) lines.push('· ' + nm); return; } if (HE[r]) { const st = [p.required && 'חובה', p.expanded === true && 'מורחב', p.expanded === false && 'מכווץ', p.disabled && 'לא זמין'].filter(Boolean).join(', '); const must = /^(link|button|textbox|searchbox|checkbox|radio|combobox|image|img|heading|Iframe|menuitem|tab)$/.test(r); lines.push(`${HE[r]}${p.level ? ' רמה ' + p.level : ''}: ${nm || (must ? '*** ללא שם ***' : '')}${st ? ' (' + st + ')' : ''}`.replace(/: $/, '')); if (/^(link|button|heading|image|img|menuitem|tab)$/.test(r) && nm && r !== 'heading') return; if (r === 'heading') { for (const c of n.childIds || []) if (by.get(c)?.role?.value === 'link') go(by.get(c)); return; } } } for (const c of n.childIds || []) go(by.get(c)); };
    go(nodes.find(n => !n.parentId)); rec.axTree = lines;
    // מקלדת
    await page.evaluate(() => { document.activeElement?.blur?.(); scrollTo(0, 0); }); const tabs = []; let same = 0;
    for (let i = 0; i < 150; i++) {
      await page.keyboard.press('Tab');
      const t = await page.evaluate(() => { let e = document.activeElement; while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement; if (!e || e === document.body) return null; window.__ids ??= new WeakMap(); window.__n ??= 0; if (!__ids.has(e)) __ids.set(e, ++__n); const b = e.getBoundingClientRect(), s = getComputedStyle(e); const snap = () => { const q = getComputedStyle(e); return [q.outlineStyle, q.outlineWidth, q.outlineColor, q.boxShadow, q.backgroundColor, q.borderColor, q.color, q.textDecorationLine].join('|'); }; const on = snap(), ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0; let changed = ring; if (!ring) { const old = e.style.transition; e.style.transition = 'none'; const a = snap(); e.blur(); changed = snap() !== a; e.focus({ preventScroll: true }); e.style.transition = old; } return { id: __ids.get(e), tag: e.tagName.toLowerCase(), text: (e.getAttribute('aria-label') || e.textContent || e.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), visible: b.width > 1 && b.height > 1 && b.right > 0 && b.left < innerWidth && s.visibility !== 'hidden' && +s.opacity > 0, focusVisible: changed }; });
      if (!t) break; if (tabs.length && tabs[0].id === t.id) break; same = tabs.at(-1)?.id === t.id ? same + 1 : 0; if (same >= 3) { rec.keyboardTrap = t; break; } if (!same) tabs.push(t);
    }
    rec.keyboard = { stops: tabs.length, noFocusIndicator: tabs.filter(t => t.visible && !t.focusVisible), hiddenStops: tabs.filter(t => !t.visible), order: tabs.map(t => `${t.tag}: ${t.text}`) };
    // הגדלה ל-200%
    await page.setViewportSize({ width: mobile ? 390 : 683, height: 450 }); await page.waitForTimeout(400); rec.zoom200 = await page.evaluate(() => ({ horizontalScroll: document.documentElement.scrollWidth > innerWidth + 5, scrollWidth: document.documentElement.scrollWidth, width: innerWidth }));
  } catch (e) { rec.error = String(e.message).split('\n')[0]; }
  const slug = (decodeURIComponent(new URL(url).pathname).replace(/[^\wא-ת]+/g, '-').replace(/^-|-$/g, '') || 'home').slice(-60) + (mobile ? '-mobile' : '');
  fs.writeFileSync(path.join(out, slug + '.json'), JSON.stringify(rec, null, 1)); if (rec.axTree) fs.writeFileSync(path.join(out, slug + '-screen-reader.txt'), rec.axTree.join('\n'));
  summary.push(rec); await page.close();
}
await browser.close();
for (const r of summary) { console.log(`\n== ${r.url}`); if (r.blocked || r.error) { console.log('  לא נבדק: ' + (r.blocked || r.error)); continue; } for (const f of r.scan.findings) console.log(`  [${f.sc}] ${f.issue} x${f.count}`); console.log(`  ניגודיות: ${r.scan.contrast.fails.length} צירופים נכשלו, ${r.scan.contrast.overImageManual} על תמונה (ידני)`); console.log(`  axe 2.0: ${r.axe20.violations.map(v => v.id + ' x' + v.count).join(', ') || 'נקי'}`); console.log(`  מקלדת: ${r.keyboard?.stops} עצירות, ${r.keyboard?.noFocusIndicator.length} בלי סימון פוקוס, ${r.keyboard?.hiddenStops.length} נסתרות${r.keyboardTrap ? ', מלכודת מקלדת!' : ''}`); console.log(`  ללא שם בעץ הנגישות: ${r.axTree.filter(l => l.includes('***')).length}`); console.log(`  גלילה לרוחב ב-200%: ${r.zoom200?.horizontalScroll ? 'כן' : 'לא'}`); }
console.log('\nפלט מלא: ' + path.resolve(out)); if (summary.some(r => r.blocked || r.error)) process.exitCode = 1;
