/* בדיקת נגישות בתוך הדף. קריאה בלבד: לא משנה דבר באתר.
   שימוש: להריץ את כל הקובץ בדף (javascript_tool / page.evaluate), ואז:
     A11Y.scan()          ליקויים לפי סעיפי ת"י 5568
     A11Y.read(0,60)      הדמיית קריאה של קורא מסך, 60 שורות מההתחלה
     A11Y.lists()         רשימות כותרות / קישורים / אזורים / טפסים (כמו חלון הרכיבים בקורא מסך)
   הדמיה בלבד. לא תחליף ל-NVDA, JAWS או VoiceOver. */
window.A11Y = (() => {
  const SKIP = '#wpadminbar, .elementor-editor-active, script, style, noscript, template';
  const css = e => getComputedStyle(e);
  // תוכן של details סגור לא נקרא, חוץ מה-summary שלו
  const inClosed = e => { for (let d = e.parentElement?.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])')) if (!d.querySelector(':scope > summary')?.contains(e)) return true; return false; };
  const hiddenAT = e => {
    if (e.closest(SKIP) || e.closest('[aria-hidden="true"], [inert]') || inClosed(e)) return true;
    for (let n = e; n && n.nodeType === 1; n = n.parentElement || (n.getRootNode().host || null)) {
      if (css(n).display === 'none') return true;
    }
    return ['hidden', 'collapse'].includes(css(e).visibility);
  };
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const byIds = ids => clean((ids || '').split(/\s+/).map(i => document.getElementById(i)).filter(Boolean).map(n => n.textContent).join(' '));
  // טקסט מתוך התוכן, כולל alt ו-aria-label של צאצאים
  const contentName = e => {
    let out = '';
    for (const n of e.childNodes) {
      if (n.nodeType === 3) { out += n.textContent; continue; }
      if (n.nodeType !== 1 || n.matches(SKIP) || n.getAttribute('aria-hidden') === 'true' || css(n).display === 'none' || css(n).visibility === 'hidden') continue;
      const al = clean(n.getAttribute('aria-label'));
      if (al) out += ' ' + al + ' ';
      else if (n.tagName === 'IMG') out += ' ' + (n.getAttribute('alt') || '') + ' ';
      else if (n.tagName.toLowerCase() === 'svg') out += ' ' + (n.querySelector(':scope > title')?.textContent || '') + ' ';
      else out += (css(n).display === 'inline' ? '' : ' ') + contentName(n) + (css(n).display === 'inline' ? '' : ' ');
    }
    return clean(out);
  };
  const name = e => {
    const lb = byIds(e.getAttribute('aria-labelledby')); if (lb) return lb;
    const al = clean(e.getAttribute('aria-label')); if (al) return al;
    const t = e.tagName;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(t)) {
      if (e.labels?.length) { const l = clean([...e.labels].map(contentName).join(' ')); if (l) return l; }
      if (/^(submit|button|reset)$/.test(e.type)) return clean(e.value) || clean(e.title) || (e.type === 'submit' ? 'שליחה' : '');
      if (e.type === 'image') return clean(e.alt) || clean(e.title);
      return clean(e.title) || clean(e.placeholder);
    }
    if (t === 'IMG') return clean(e.getAttribute('alt')) || clean(e.title);
    if (t.toLowerCase() === 'svg') return clean(e.querySelector(':scope > title')?.textContent);
    if (t === 'IFRAME') return clean(e.title);
    return contentName(e) || clean(e.title);
  };
  const role = e => {
    const r = (e.getAttribute('role') || '').trim().split(/\s+/)[0]; if (r) return r;
    const t = e.tagName;
    if (t === 'A') return e.hasAttribute('href') ? 'link' : '';
    if (t === 'BUTTON' || t === 'SUMMARY') return 'button';
    if (/^H[1-6]$/.test(t)) return 'heading';
    if (t === 'INPUT') return ({ checkbox: 'checkbox', radio: 'radio', range: 'slider', submit: 'button', button: 'button', reset: 'button', image: 'button', hidden: '' })[e.type] ?? 'textbox';
    return ({ TEXTAREA: 'textbox', SELECT: 'combobox', IMG: 'img', NAV: 'navigation', MAIN: 'main', IFRAME: 'iframe', TABLE: 'table', UL: 'list', OL: 'list', DIALOG: 'dialog', VIDEO: 'video', AUDIO: 'audio' })[t]
      || (t === 'HEADER' && !e.closest('article,section,main,aside,nav') ? 'banner' : t === 'FOOTER' && !e.closest('article,section,main,aside,nav') ? 'contentinfo' : '');
  };
  const HE = { link: 'קישור', button: 'כפתור', checkbox: 'תיבת סימון', radio: 'לחצן בחירה', textbox: 'שדה עריכה', combobox: 'תיבה משולבת', slider: 'מחוון', img: 'תמונה', navigation: 'אזור ניווט', main: 'אזור תוכן ראשי', banner: 'אזור כותרת עליונה', contentinfo: 'אזור כותרת תחתונה', iframe: 'מסגרת', table: 'טבלה', list: 'רשימה', dialog: 'חלון דו-שיח', video: 'וידאו', audio: 'שמע', tab: 'לשונית', menuitem: 'פריט תפריט', switch: 'מתג', search: 'אזור חיפוש', form: 'טופס' };
  const LEAF = new Set(['link', 'button', 'checkbox', 'radio', 'textbox', 'combobox', 'slider', 'img', 'heading', 'iframe', 'tab', 'menuitem', 'switch', 'video', 'audio']);
  const states = e => [
    e.required || e.getAttribute('aria-required') === 'true' ? 'חובה' : '',
    e.getAttribute('aria-expanded') === 'true' ? 'מורחב' : e.getAttribute('aria-expanded') === 'false' ? 'מכווץ' : '',
    e.checked === true ? 'מסומן' : (e.type === 'checkbox' || e.type === 'radio') ? 'לא מסומן' : '',
    e.disabled ? 'לא זמין' : '', e.getAttribute('aria-current') && e.getAttribute('aria-current') !== 'false' ? 'נוכחי' : '',
    e.getAttribute('aria-invalid') === 'true' ? 'ערך שגוי' : ''].filter(Boolean).join(', ');
  const sel = e => {
    const c = [...e.classList].filter(x => !/^(elementor-(element|widget|repeater-item)|e-)/.test(x) || /elementor-element-\w{7}/.test(x)).slice(0, 2).join('.');
    const p = e.closest('[data-id]');
    return (p && p !== e ? `[data-id="${p.dataset.id}"] ` : '') + e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (c ? '.' + c : '');
  };
  const all = q => [...document.querySelectorAll(q)].filter(e => !hiddenAT(e));

  // ---- הדמיית קריאה ----
  let cache = null;
  const walk = () => {
    const out = [`[דף] ${clean(document.title) || '*** ללא כותרת דף ***'} | שפה: ${document.documentElement.lang || '*** חסרה ***'}`];
    const visit = n => {
      if (n.nodeType === 3) { const t = clean(n.textContent); if (t) { const l = out.length - 1; if (out[l]?.startsWith('· ')) out[l] += ' ' + t; else out.push('· ' + t); } return; }
      if (n.nodeType !== 1 || n.matches(SKIP) || n.getAttribute('aria-hidden') === 'true' || n.hasAttribute('inert')) return;
      const s = css(n); if (s.display === 'none' || inClosed(n)) return;
      const r = role(n), inv = s.visibility === 'hidden';
      if (!inv && LEAF.has(r)) {
        const nm = name(n);
        if (r === 'img') { if (n.tagName === 'IMG' && n.getAttribute('alt') === '') return; out.push(`תמונה: ${nm || '*** ללא תיאור (' + (n.src || '').split('/').pop().split('?')[0].slice(0, 40) + ') ***'}`); return; }
        if (r === 'heading') {
          const lv = n.getAttribute('aria-level') || n.tagName[1];
          const a = n.querySelector('a[href],button');
          out.push(`כותרת רמה ${lv}${a ? ', קישור' : ''}: ${nm || '*** ריקה ***'}`); return;
        }
        const st = [states(n), n.tagName === 'SUMMARY' ? (n.parentElement.open ? 'מורחב' : 'מכווץ') : ''].filter(Boolean).join(', ');
        out.push(`${HE[r] || r}: ${nm || '*** ללא שם ***'}${st ? ' (' + st + ')' : ''}`); return;
      }
      if (!inv && ['navigation', 'main', 'banner', 'contentinfo', 'table', 'dialog', 'search', 'form'].includes(r)) out.push(`[${HE[r]}${n.getAttribute('aria-label') || n.getAttribute('aria-labelledby') ? ': ' + name(n) : ''}]`);
      if (!inv && r === 'list') out.push(`[רשימה, ${[...n.children].filter(c => css(c).display !== 'none').length} פריטים]`);
      if (n.shadowRoot) [...n.shadowRoot.childNodes].forEach(visit);
      if (!inv || n.children.length) [...n.childNodes].forEach(c => { if (!(inv && c.nodeType === 3)) visit(c); });
      if (s.display !== 'inline' && out[out.length - 1]?.startsWith('· ')) out.push('');
    };
    visit(document.body); return out.filter(Boolean);
  };
  const read = (from = 0, n = 60) => { if (!cache || from === 0) cache = walk(); return { total: cache.length, lines: cache.slice(from, from + n) }; };

  // ---- ניגודיות ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lum = c => { const a = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bg = e => { const st = []; for (let n = e; n; n = n.parentElement) { const s = css(n); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) st.push(c); if (c[3] >= 1) break; } return st.reverse().reduce((b, f) => over(f, b), [255, 255, 255, 1]); };
  const contrast = () => {
    const m = new Map(); let unknown = 0;
    for (const e of document.body.querySelectorAll('*')) {
      if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      if (hiddenAT(e) || e.closest('.elementor-screen-only,.screen-reader-text,.sr-only,[disabled]')) continue;
      const b = e.getBoundingClientRect(); if (b.width < 3 || b.height < 3) continue;
      const s = css(e); if (+s.opacity === 0) continue;
      const g = bg(e); if (!g) { unknown++; continue; }
      const f = over(rgba(s.color), g), k = ratio(f, g), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
      if (k < 1.05 || k >= (big ? 3 : 4.5)) continue;
      const key = s.color + '|' + g.map(Math.round).slice(0, 3); const o = m.get(key) || { sc: '1.4.3', color: s.color, bg: `rgb(${g.map(Math.round).slice(0, 3)})`, ratio: +k.toFixed(2), need: big ? 3 : 4.5, count: 0, sel: sel(e), text: clean(e.textContent).slice(0, 40) };
      o.count++; m.set(key, o);
    }
    return { fails: [...m.values()].sort((a, b) => b.count - a.count).slice(0, 25), overImageManual: unknown };
  };

  const scan = () => {
    const f = []; const add = (sc, issue, els) => { if (els.length) f.push({ sc, issue, count: els.length, where: els.slice(0, 6).map(e => sel(e) + (e.src ? ' «' + e.src.split('/').pop().split('?')[0].slice(0, 40) + '»' : e.textContent?.trim() ? ' «' + clean(e.textContent).slice(0, 30) + '»' : '')) }); };
    const de = document.documentElement, raw = q => [...document.querySelectorAll(q)];
    if (!clean(document.title)) f.push({ sc: '2.4.2', issue: 'אין כותרת לדף', count: 1 });
    if (!de.lang) f.push({ sc: '3.1.1', issue: 'אין הגדרת שפה', count: 1 });
    else if (!/^he/i.test(de.lang) && (document.body.textContent.match(/[א-ת]/g) || []).length > 300) f.push({ sc: '3.1.1', issue: 'הדף בעברית אבל השפה מוגדרת ' + de.lang, count: 1 });
    add('1.1.1', 'תמונה בלי alt', all('img:not([alt])').filter(e => !/^(presentation|none)$/.test(e.getAttribute('role') || '')));
    add('1.1.1', 'alt שהוא שם קובץ', all('img[alt]').filter(e => /\.(jpe?g|png|webp|gif|svg)$|^(img|dsc|image|screenshot|whatsapp)[-_ ]?\w*\d/i.test(e.alt.trim())));
    add('2.4.4 / 4.1.2', 'קישור בלי שם', all('a[href]').filter(e => !name(e)));
    add('2.4.4', 'טקסט קישור כללי (לבדוק הקשר)', all('a[href]').filter(e => /^(לחץ כאן|לחצו כאן|כאן|קרא עוד|קראו עוד|למידע נוסף|לפרטים|עוד|read more|click here|more)\W*$/i.test(name(e))));
    add('4.1.2', 'כפתור בלי שם', all('button,[role=button],input[type=button],input[type=image]').filter(e => !name(e)));
    add('2.1.1', 'רכיב לחיץ שלא נגיש במקלדת', all('[onclick],[role=button],[role=tab],[role=link]').filter(e => !/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(e.tagName) && !e.hasAttribute('tabindex') && !e.querySelector('a[href],button')));
    add('2.1.1', 'עוגן בלי href שמשמש ככפתור', all('a:not([href])').filter(e => css(e).cursor === 'pointer' && !e.hasAttribute('tabindex')));
    add('2.4.3', 'tabindex חיובי משבש סדר ניווט', all('[tabindex]').filter(e => e.tabIndex > 0));
    const fields = all('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=image]):not([type=reset]),select,textarea').filter(e => e.getBoundingClientRect().width > 0 && e.tabIndex !== -1);
    const labelled = e => byIds(e.getAttribute('aria-labelledby')) || clean(e.getAttribute('aria-label')) || [...(e.labels || [])].some(l => contentName(l)) || clean(e.title);
    add('1.3.1 / 3.3.2', 'שדה בלי תווית (placeholder אינו תווית)', fields.filter(e => !labelled(e)));
    add('3.3.2', 'תווית באנגלית באתר עברי', /^he/i.test(de.lang) ? fields.filter(e => /^[a-z _-]{2,}$/i.test(name(e))) : []);
    const groups = new Set(fields.filter(e => e.type === 'radio' && !e.closest('fieldset,[role=radiogroup],[role=group]')).map(e => e.name)); if (groups.size) f.push({ sc: '1.3.1', issue: 'קבוצת לחצני בחירה בלי fieldset/legend', count: groups.size, where: [...groups] });
    const hs = all('h1,h2,h3,h4,h5,h6,[role=heading]'), lv = e => +(e.getAttribute('aria-level') || e.tagName[1]);
    if (!hs.length) f.push({ sc: '2.4.10 / 1.3.1', issue: 'אין כותרות H בדף', count: 1 });
    add('2.4.6', 'כותרת ריקה', hs.filter(e => !name(e)));
    add('2.4.10 (לבדיקה)', 'דילוג ברמות הכותרות', hs.filter((e, i) => i && lv(e) - lv(hs[i - 1]) > 1));
    add('1.3.1 (לבדיקה)', 'טקסט שנראה ככותרת אבל אינו H', all('p,div,span').filter(e => { const s = css(e), t = clean(e.textContent); return !e.children.length && t.length > 3 && t.length < 80 && parseFloat(s.fontSize) >= 24 && +s.fontWeight >= 600 && !e.closest('h1,h2,h3,h4,h5,h6,a,button,[role=heading]'); }));
    if (!document.querySelector('main,[role=main]') && !hs.length && !raw('a[href^="#"]').slice(0, 5).some(a => /דלג|skip/i.test(a.textContent))) f.push({ sc: '2.4.1', issue: 'אין דרך לדלג על התפריט (דילוג, main או כותרות)', count: 1 });
    add('4.1.2', 'iframe בלי title', all('iframe').filter(e => !name(e) && e.getBoundingClientRect().width > 5));
    const ids = {}; raw('[id]').forEach(e => { if (e.id) (ids[e.id] ??= []).push(e); }); const dup = Object.entries(ids).filter(([, v]) => v.length > 1); if (dup.length) f.push({ sc: '4.1.1', issue: 'id כפול', count: dup.length, where: dup.slice(0, 8).map(d => d[0]) });
    add('4.1.2', 'aria-labelledby / describedby / controls שמפנה ל-id שלא קיים', all('[aria-labelledby],[aria-describedby]').filter(e => ['aria-labelledby', 'aria-describedby'].some(a => (e.getAttribute(a) || '').split(/\s+/).filter(Boolean).some(i => !document.getElementById(i)))));
    add('4.1.2', 'רכיב ממוקד בתוך aria-hidden', raw('[aria-hidden="true"] a[href],[aria-hidden="true"] button,[aria-hidden="true"] input').filter(e => e.tabIndex >= 0 && e.getClientRects().length && css(e).visibility !== 'hidden' && !e.closest('[inert],#wpadminbar')));
    add('1.3.1', 'טבלת נתונים בלי th', all('table').filter(t => !/^(presentation|none)$/.test(t.getAttribute('role') || '') && t.rows.length > 1 && t.rows[0]?.cells.length > 1 && !t.querySelector('th')));
    const vp = document.querySelector('meta[name=viewport]')?.content || ''; if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?(\D|$)/i.test(vp)) f.push({ sc: '1.4.4', issue: 'הגדלת תצוגה חסומה ב-viewport', count: 1 });
    add('1.4.1', 'קישור בטקסט שמזוהה רק בצבע', all('p a[href],li a[href]').filter(e => { const p = e.parentElement, s = css(e), q = css(p); const alone = clean(p.textContent) === clean(e.textContent); if (alone || e.closest('nav,.menu,footer')) return false; if (s.textDecorationLine.includes('underline') || +s.fontWeight - +q.fontWeight >= 200 || parseFloat(s.borderBottomWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)') return false; return ratio(rgba(s.color), rgba(q.color)) < 3; }));
    add('1.4.2 / 2.2.2', 'מדיה שמתנגנת מעצמה', raw('video[autoplay],audio[autoplay]').filter(e => !e.closest(SKIP)));
    add('2.2.2 (לבדיקה)', 'קרוסלה / טקסט מתחלף אוטומטי', raw('[data-settings],[data-swiper-autoplay],marquee').filter(e => e.tagName === 'MARQUEE' || e.hasAttribute('data-swiper-autoplay') || /"autoplay":\s*"?(yes|true)|"loop":\s*"?(yes|true)/.test(e.getAttribute('data-settings') || '')));
    add('2.2.2', 'תנועה אינסופית ב-CSS (סרט נע, סיבוב): נדרש כפתור עצירה, hover לא מספיק', [...document.body.querySelectorAll('*')].filter(e => { const c = css(e); return c.animationName !== 'none' && c.animationIterationCount.includes('infinite') && parseFloat(c.animationDuration) > 0 && e.getClientRects().length && !e.closest(SKIP); }));
    const dl = {}; all('a[href]').forEach(e => { const k = name(e) + '|' + e.href; (dl[k] ??= []).push(e); }); add('2.4.3 (לבדיקה)', 'סרט משוכפל: אותם קישורים נקראים פעמיים. להוסיף לעותק aria-hidden, ולקישורים שבו tabindex=-1 (inert חוסם גם לחיצות עכבר)', Object.values(dl).filter(v => v.length > 1 && v[0].parentElement !== v[1].parentElement && v.some(x => { for (let n = x; n; n = n.parentElement) if (css(n).animationIterationCount.includes('infinite') && css(n).animationName !== 'none') return true; return false; })).map(v => v[1]));
    add('1.2.2', 'וידאו באתר בלי כתוביות (track)', all('video').filter(v => !v.muted && !v.querySelector('track[kind=captions],track[kind=subtitles]')));
    // טופס הנציבות: 3.1.2 שפת חלקים, 1.1.1 CAPTCHA, 1.1.1 מולטימדיה משובצת
    if (/^he/i.test(de.lang)) add('3.1.2 (לבדיקה)', 'קטע באנגלית בלי lang (קורא מסך יקריא במבטא עברי)', all('p,li,span,a,button,h1,h2,h3,h4,h5,h6,label,td').filter(e => { const t = clean([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ')); return /[A-Za-z]{2,}(\s+[A-Za-z]{2,}){2,}/.test(t) && !/[א-ת]/.test(t) && !e.closest('[lang]:not(html)'); }));
    add('1.1.1 (לבדיקה)', 'CAPTCHA: לוודא חלופה נגישה (שמע / בדיקה שקופה)', raw('iframe[src*="recaptcha"],iframe[src*="hcaptcha"],iframe[src*="turnstile"],.g-recaptcha,.h-captcha,.cf-turnstile'));
    add('1.1.1', 'מולטימדיה משובצת בלי שם (object/embed)', all('object,embed').filter(e => !clean(e.getAttribute('aria-label')) && !clean(e.getAttribute('title'))));
    const a = raw('a[href]').filter(x => /נגישות/.test(name(x))).map(x => x.getAttribute('href')); if (!a.some(h => h && !/^#?$|^javascript/i.test(h))) f.push({ sc: 'תקנה 35ה', issue: 'אין קישור תקין להצהרת נגישות', count: 1 });
    return { url: location.pathname, title: document.title, lang: de.lang, dir: de.dir || css(document.body).direction, findings: f, contrast: contrast(),
      docs: [...new Set(raw('a[href]').map(x => x.href.split('?')[0]).filter(h => /\.(pdf|docx?|xlsx?|pptx?)$/i.test(h)))].length,
      widget: raw('script[src]').some(s => /userway|equalweb|nagish|accessibe|enable/i.test(s.src)) };
  };
  const lists = () => ({
    headings: all('h1,h2,h3,h4,h5,h6,[role=heading]').map(e => `H${e.getAttribute('aria-level') || e.tagName[1]} ${name(e) || '***'}`).slice(0, 80),
    links: all('a[href]').map(e => name(e) || '*** ללא שם ***').slice(0, 150),
    landmarks: all('header,nav,main,footer,[role=banner],[role=navigation],[role=main],[role=contentinfo],[role=search]').map(e => (HE[role(e)] || role(e)) + (e.getAttribute('aria-label') ? ': ' + e.getAttribute('aria-label') : '')).filter(Boolean),
    fields: all('input:not([type=hidden]),select,textarea,button').map(e => `${HE[role(e)] || role(e)}: ${name(e) || '*** ללא שם ***'}`).slice(0, 80) });
  return { scan, read, lists, contrast };
})();
