// Runs inside web.whatsapp.com. Watches the page with a MutationObserver and reports new incoming
// messages from the chats chosen in settings — from the chat list (chat closed) or the open conversation.
(() => {
  const norm = s => (s || '').normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
  let chats = []; // normalized names

  function loadChats(raw) {
    chats = String(raw || '').split('\n').map(norm).filter(Boolean);
  }
  chrome.storage.local.get('chats').then(s => { loadChats(s.chats); tick(); });
  chrome.storage.onChanged.addListener(ch => { if (ch.chats) { loadChats(ch.chats.newValue); last.clear(); } });

  const whichChat = s => { const n = norm(s); return n && chats.includes(n) ? n : null; };

  const send = text => {
    text = String(text || '').replace(/[‎‏‪-‮]/g, '').trim();
    // presence lines shown in the chat-list preview, not messages
    if (!text || /typing…|typing\.\.\.|recording audio|מקליד|מקלידה|מקליט|מקליטה/i.test(text)) return;
    chrome.runtime.sendMessage({ type: 'message', text }).catch(() => {});
  };

  // ---- chat list ----
  const last = new Map(); // chat -> last preview seen (first sighting is not reported)
  function rows() {
    const side = document.querySelector('#pane-side');
    if (!side) return [];
    const out = [];
    for (const el of side.querySelectorAll('span[title]')) {
      const chat = whichChat(el.getAttribute('title'));
      const row = chat && (el.closest('[role="listitem"]') || el.closest('[role="row"]'));
      if (row) out.push({ chat, row });
    }
    return out;
  }
  function preview(row) {
    // my own outgoing messages show a tick icon in the preview: ignore them
    if (row.querySelector('[data-icon*="check"], [data-icon*="status-"]')) return { outgoing: true, text: row.innerText };
    const titles = [...row.querySelectorAll('span[title]')].map(s => s.getAttribute('title')).filter(t => t && !whichChat(t));
    let text = titles[titles.length - 1];
    if (!text) {
      const lines = row.innerText.split('\n').map(l => l.trim()).filter(Boolean);
      text = lines.filter(l => !whichChat(l) && !/^\d{1,2}:\d{2}/.test(l) && !/^\d+$/.test(l)).pop() || '';
    }
    return { text };
  }
  function checkList() {
    for (const { chat, row } of rows()) {
      const p = preview(row);
      const prev = last.get(chat);
      last.set(chat, p.text);
      if (prev === undefined || p.outgoing || !p.text || p.text === prev) continue;
      send(p.text);
    }
  }

  // ---- open conversation ----
  const seenIds = new Set();
  let primedFor = null;
  function openChat() {
    const h = document.querySelector('#main header');
    if (!h) return null;
    for (const el of h.querySelectorAll('span, div[title]')) {
      const c = whichChat(el.getAttribute('title')) || whichChat(el.textContent);
      if (c) return c;
    }
    return null;
  }
  function checkOpen() {
    const chat = openChat();
    if (!chat) { primedFor = null; return; }
    for (const m of document.querySelectorAll('#main .message-in')) {
      const holder = m.closest('[data-id]') || m.querySelector('[data-id]');
      const id = holder && holder.getAttribute('data-id');
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      if (primedFor !== chat) continue; // messages already on screen when the chat was opened
      const t = m.querySelector('.selectable-text') || m.querySelector('.copyable-text');
      if (t) send(t.innerText);
    }
    primedFor = chat;
  }

  let scheduled = false;
  function tick() {
    scheduled = false;
    if (!chats.length) return;
    try { checkList(); checkOpen(); } catch (e) { console.warn('[street-distance]', e); }
  }
  new MutationObserver(() => {
    if (!scheduled) { scheduled = true; setTimeout(tick, 300); }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });

  // status for the toolbar popup: is WhatsApp loaded, were the chats found
  setInterval(() => {
    const found = new Set(rows().map(r => r.chat));
    chrome.runtime.sendMessage({
      type: 'status',
      status: { whatsappLoaded: !!document.querySelector('#pane-side'), watching: chats.length, found: found.size }
    }).catch(() => {});
  }, 10000);
})();
