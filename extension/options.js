import { getSettings, DEFAULTS, MODE_LABEL } from './settings.js';
import { geocodeAddress, findStreet, findCorner, route } from './geo.js';
import { extractCandidates } from './extract.js';
import { aiExtract } from './llm.js';

const $ = id => document.getElementById(id);
const radio = name => document.querySelector(`input[name=${name}]:checked`)?.value;
const say = (t, bad) => { $('msg').textContent = t; $('msg').className = bad ? 'bad' : 'good'; };
let home = null;

const ORIGINS = { anthropic: 'https://api.anthropic.com/*', openai: 'https://api.openai.com/*' };

function showProvider() {
  const p = radio('provider');
  document.querySelectorAll('.sub').forEach(d => (d.hidden = d.dataset.for !== p));
}

async function load() {
  const s = await getSettings();
  $('chats').value = s.chats;
  $('city').value = s.city;
  $('travelMode').value = s.travelMode;
  $('anthropicKey').value = s.anthropicKey;
  $('anthropicModel').value = s.anthropicModel;
  $('openaiKey').value = s.openaiKey;
  $('openaiModel').value = s.openaiModel;
  document.querySelector(`input[name=homeMode][value=${s.homeMode}]`).checked = true;
  document.querySelector(`input[name=provider][value=${s.provider}]`).checked = true;
  home = s.home;
  $('homeLabel').textContent = home ? '✓ ' + home.label : 'Not set yet';
  showProvider();
}

$('findHome').onclick = async () => {
  const q = $('homeAddress').value.trim();
  if (!q) return;
  $('homeLabel').textContent = 'Searching…';
  try {
    home = await geocodeAddress(q);
    $('homeLabel').textContent = home ? '✓ ' + home.label : 'Not found, try adding the city';
  } catch (e) { $('homeLabel').textContent = e.message; }
};

document.querySelectorAll('input[name=provider]').forEach(r => (r.onchange = showProvider));

async function collect() {
  return {
    chats: $('chats').value.trim(),
    homeMode: radio('homeMode') || DEFAULTS.homeMode,
    home,
    city: $('city').value.trim(),
    travelMode: $('travelMode').value,
    provider: radio('provider') || 'none',
    anthropicKey: $('anthropicKey').value.trim(),
    anthropicModel: $('anthropicModel').value.trim() || DEFAULTS.anthropicModel,
    openaiKey: $('openaiKey').value.trim(),
    openaiModel: $('openaiModel').value.trim() || DEFAULTS.openaiModel
  };
}

$('save').onclick = async () => {
  const s = await collect();
  if (s.provider !== 'none') {
    // ask Chrome for access to the chosen AI provider only now, when the user picks one
    const ok = await chrome.permissions.request({ origins: [ORIGINS[s.provider]] });
    if (!ok) { say('Permission for the AI provider was declined', true); return; }
  }
  await chrome.storage.local.set(s);
  if (!s.chats) say('Saved. Add at least one chat name.', true);
  else if (!s.home && s.homeMode === 'address') say('Saved. Set your address and press Find.', true);
  else say('Saved ✓ Reload the WhatsApp Web tab once.');
};

$('test').onclick = async () => {
  const s = await collect();
  const sample = s.city ? `דחוף! הרצל 10 ${s.city}, ק.2` : 'דחוף! הרצל 10, ק.2';
  say('Testing: ' + sample + ' …');
  try {
    if (s.provider !== 'none') await chrome.permissions.request({ origins: [ORIGINS[s.provider]] });
    const ai = await aiExtract(sample, s).catch(e => { throw new Error(e.message); });
    const c = (ai && ai.streets.length ? ai : null) || extractCandidates(sample, s.city)[0];
    if (!c) throw new Error('No street found in the sample');
    const from = s.home;
    if (!from) throw new Error('Set your address first (press Find)');
    const place = c.streets.length === 2
      ? await findCorner(c.streets[0], c.streets[1], c.city || s.city, from)
      : await findStreet(c.streets[0], c.number, c.city || s.city, from);
    if (!place) throw new Error(`"${c.streets.join(' / ')}" not found on the map`);
    const r = await route(from, place, s.travelMode);
    say(`✓ ${c.streets.join(' פינת ')}${place.city ? ' — ' + place.city : ''}: ${r.approx ? '~' : ''}${Math.round(r.min)} min ${MODE_LABEL[s.travelMode]}, ${r.km.toFixed(1)} km` +
      (ai ? ` (read by ${s.provider === 'anthropic' ? 'Claude' : 'OpenAI'})` : ' (read by free rules)'));
  } catch (e) { say(e.message, true); }
};

load();
