import { getSettings, MODE_LABEL } from './settings.js';
import { extractCandidates } from './extract.js';
import { aiExtract } from './llm.js';
import { findStreet, findCorner, route } from './geo.js';

// ---------- where am I ----------
async function currentPosition() {
  // Service workers can't use geolocation, so ask a hidden offscreen page (Chrome's documented pattern).
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['GEOLOCATION'],
      justification: 'Distance from your current location to the address in the message'
    });
  }
  const pos = await chrome.runtime.sendMessage({ type: 'get-position', target: 'offscreen' });
  if (!pos || pos.error) throw new Error(pos?.error || 'Location unavailable');
  return { lat: pos.lat, lon: pos.lon };
}

async function origin(s) {
  if (s.homeMode === 'current') {
    try { return await currentPosition(); } catch (e) { if (!s.home) throw e; }
  }
  if (!s.home) throw new Error('Set your location in the extension settings');
  return s.home;
}

// ---------- message -> distance ----------
async function locate(c, city, from) {
  return c.streets.length === 2
    ? findCorner(c.streets[0], c.streets[1], c.city || city, from)
    : findStreet(c.streets[0], c.number, c.city || city, from);
}

async function handle(text) {
  const s = await getSettings();
  let candidates = [];
  let aiError = null;
  try {
    const ai = await aiExtract(text, s);
    if (ai) {
      if (!ai.streets.length) return null; // the AI says there is no address
      candidates.push(ai);
    }
  } catch (e) { aiError = e.message; }
  candidates.push(...extractCandidates(text, s.city));
  if (!candidates.length) return null;

  const from = await origin(s);
  for (const c of candidates.slice(0, 4)) {
    const place = await locate(c, s.city, from);
    if (!place) continue;
    const r = await route(from, place, s.travelMode);
    const name = c.streets.join(' פינת ') + (c.number && c.streets.length === 1 ? ' ' + c.number : '');
    return {
      name,
      city: place.city,
      minutes: Math.max(1, Math.round(r.min)),
      km: Math.round(r.km * 10) / 10,
      approx: r.approx,
      mode: MODE_LABEL[s.travelMode] || s.travelMode,
      aiError
    };
  }
  return { name: candidates[0].streets.join(' פינת '), notFound: true, aiError };
}

// ---------- output ----------
function notify(res) {
  const title = res.notFound ? `📍 ${res.name}` : `📍 ${res.name}${res.city ? ' — ' + res.city : ''}`;
  const message = res.notFound
    ? 'Could not find this address on the map'
    : `${res.approx ? '~' : ''}${res.minutes} min ${res.mode}, ${res.km} km`;
  chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon128.png', title, message, priority: 2 });
}

async function remember(text, res) {
  const { history = [] } = await chrome.storage.local.get('history');
  history.unshift({ at: Date.now(), text: text.slice(0, 200), ...res });
  await chrome.storage.local.set({ history: history.slice(0, 30) });
}

// ---------- messages from the WhatsApp tab ----------
const recent = new Map(); // text -> time, drops repeats (chat list preview + open chat report the same message)
let queue = Promise.resolve();

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.target === 'offscreen') return;
  if (msg.type === 'status') {
    chrome.storage.session.set({ status: { ...msg.status, at: Date.now() } });
    return;
  }
  if (msg.type !== 'message' || !msg.text) return;
  const now = Date.now();
  for (const [t, at] of recent) if (now - at > 60000) recent.delete(t);
  if (recent.has(msg.text)) return;
  recent.set(msg.text, now);

  queue = queue.then(async () => {
    try {
      const res = await handle(msg.text);
      if (!res) return;
      notify(res);
      await remember(msg.text, res);
    } catch (e) {
      chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon128.png', title: 'Street Distance', message: e.message, priority: 1 });
    }
  });
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage();
});
