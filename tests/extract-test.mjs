// Checks the free text rules against typical dispatch messages. Run: node tests/extract-test.mjs
import { extractCandidates } from '../extension/extract.js';

const cases = [
  ['הר סיני פינת עוזיאל ברחוב\nחשש', ['הר סיני', 'עוזיאל']],
  ['‫אלישע 10‬', ['אלישע']],
  ['דחוף! מישהו קרוב לרחוב זוננפלד?', ['זוננפלד']],
  ['רבי עקיבא 85 בני ברק נפילה', ['רבי עקיבא']],
  ['מישהו יכול לאסוף חבילה מרחוב הרצל 12 בתל אביב?', ['הרצל']],
  ['ק.3 ד.9 קוצר נשימה', null],
  ['יש לנו רגיל במשמרת פנוי?', null],
  ['@+972 50-000-0000', null]
];

let failed = 0;
for (const [msg, want] of cases) {
  const got = extractCandidates(msg, 'בני ברק');
  const first = got[0]?.streets || null;
  const ok = JSON.stringify(first) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(ok ? '✓' : '✗', JSON.stringify(msg), '→', JSON.stringify(first), ok ? '' : `(expected ${JSON.stringify(want)})`);
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
