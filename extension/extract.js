// Free, rule-based street extraction (no AI). Tuned for Hebrew dispatch messages, works for simple English too.
// Returns candidates, best first: [{ streets: ['הרצל'], number: '12' }, { streets: ['הר סיני', 'עוזיאל'] }, ...]
// The caller tries them against the map until one is found, so a few wrong guesses are fine.

const STOP = new Set([
  'יש', 'דחוף', 'דחופה', 'כתובת', 'רחוב', 'רח', 'ברחוב', 'ברח', 'מרחוב', 'פינת', 'פינה', 'אירוע', 'קריאה', 'עכשיו',
  'מישהו', 'קרוב', 'קרובה', 'ליד', 'בקרבת', 'מי', 'פנוי', 'זמין', 'את', 'של', 'על', 'עם', 'גם', 'רק', 'כן', 'לא',
  'בניין', 'בנין', 'קומה', 'דירה', 'כניסה', 'מספר', 'בית', 'street', 'st', 'corner', 'of', 'the', 'at', 'near'
]);
// common dispatch words that follow an address and are not part of it (Hebrew medical / call-type words)
const TRAILING = new Set(['חשש', 'נפילה', 'מחוסר', 'הכרה', 'קוצר', 'נשימה', 'כאב', 'חזה', 'פציעה', 'פצוע', 'פצועה',
  'דימום', 'עילפון', 'התעלפות', 'פרכוס', 'פרכוסים', 'תאונה', 'לידה', 'רגיל', 'דחוף']);

const WORD = /^[֐-׿A-Za-z][֐-׿A-Za-z'"׳״\-]*$/;

export function clean(text) {
  return String(text || '')
    .replace(/[‎‏‪-‮⁦-⁩]/g, '')
    .replace(/\+?\d[\d\s\-]{7,}\d/g, ' ')                      // phone numbers
    .replace(/(^|\s)(ק|קומה|ד|דירה|כניסה|כ)['.׳]?\s*\d+[א-ת]?/g, ' ') // floor / apartment / entrance: ק.3 ד.9
    .replace(/[(),;:!?•\n\r\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function words(s) {
  return s.split(' ').map(w => w.replace(/^[-'"]+|[-'".]+$/g, '')).filter(Boolean);
}

function streetWords(list) {
  // keep street-looking words, stop at the first word that clearly isn't part of a name
  const out = [];
  for (const w of list) {
    const bare = w.replace(/['׳.]$/, '');
    if (!WORD.test(w) || TRAILING.has(bare)) break;
    if (STOP.has(bare.toLowerCase())) { if (out.length) break; else continue; }
    out.push(w);
  }
  return out;
}

function stripPrefix(w) {
  // "בהרצל" -> "הרצל", "מהרצל" -> "הרצל" (one-letter Hebrew prepositions)
  return /^[בלמו][֐-׿]{3,}$/.test(w) ? w.slice(1) : null;
}

export function extractCandidates(raw, city = '') {
  let text = clean(raw);
  const cityWords = city ? words(clean(city)) : [];
  if (city) text = text.split(clean(city)).join(' ').replace(/\s+/g, ' ').trim();
  const out = [];
  const seen = new Set();
  const add = (streets, number) => {
    streets = streets.map(s => s.trim()).filter(s => s.length >= 2 && !cityWords.includes(s));
    if (!streets.length) return;
    const key = streets.join('|') + '#' + (number || '');
    if (!seen.has(key)) { seen.add(key); out.push(number ? { streets, number } : { streets }); }
  };

  // 1. corners: "X פינת Y", "X/Y", "X corner of Y"
  const corner = text.match(/(.+?)\s+(?:פינת|פינה|פ'|corner of|&)\s+(.+)/i) || text.match(/(.+?)\s*\/\s*(.+)/);
  if (corner) {
    const left = streetWords(words(corner[1]).reverse()).reverse();
    const right = streetWords(words(corner[2]));
    // longest names first ("הר סיני" before "סיני"); junk words were already cut off by streetWords
    for (let l = Math.min(3, left.length); l >= 1; l--)
      for (let r = Math.min(3, right.length); r >= 1; r--)
        add([left.slice(-l).join(' '), right.slice(0, r).join(' ')]);
  }

  // 2. after "רחוב" / "רח'" / "ברחוב" / "street"
  for (const m of text.matchAll(/(?:^|\s)(?:ב|מ|ל)?(?:רחוב|רח['׳.]?|street|st\.)\s+(.+)/gi)) {
    const rest = words(m[1]);
    const name = streetWords(rest);
    const num = rest[name.length] && /^\d+[א-ת]?$/.test(rest[name.length]) ? rest[name.length] : undefined;
    for (let n = Math.min(3, name.length); n >= 1; n--) add([name.slice(0, n).join(' ')], num);
  }

  // 3. "<name> <number>": words right before a house number
  const ws = words(text);
  ws.forEach((w, i) => {
    if (!/^\d{1,4}[א-ת]?$/.test(w) || i === 0) return;
    const name = streetWords(ws.slice(Math.max(0, i - 3), i).reverse()).reverse();
    for (let n = Math.min(3, name.length); n >= 1; n--) {
      const s = name.slice(-n);
      add([s.join(' ')], w);
      const p = n === 1 && stripPrefix(s[0]);
      if (p) add([p], w);
    }
  });

  // 4. short message that is just a name ("אלישע", "הר סיני")
  const plain = streetWords(ws);
  if (plain.length && plain.length <= 3 && ws.length <= 4) {
    for (let n = plain.length; n >= 1; n--) add([plain.slice(0, n).join(' ')]);
  }

  return out.slice(0, 6);
}
