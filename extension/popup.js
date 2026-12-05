const $ = id => document.getElementById(id);
$('settings').onclick = e => { e.preventDefault(); chrome.runtime.openOptionsPage(); };

(async () => {
  const { status } = await chrome.storage.session.get('status');
  const { history = [], chats = '' } = await chrome.storage.local.get(['history', 'chats']);
  const fresh = status && Date.now() - status.at < 30000;
  let text, ok = false;
  if (!chats.trim()) text = 'No chats chosen yet. Open Settings.';
  else if (!fresh) text = 'WhatsApp Web is not open (or needs a reload).';
  else if (!status.whatsappLoaded) text = 'WhatsApp Web is loading…';
  else if (!status.found) text = 'Chat not found in your chat list. Check the name in Settings.';
  else { text = `Watching ${status.found} of ${status.watching} chat(s) ✓`; ok = true; }
  $('status').textContent = text;
  $('status').className = 'status ' + (ok ? 'good' : 'bad');

  const ul = $('history');
  if (!history.length) ul.innerHTML = '<li class="hint">Nothing yet</li>';
  for (const h of history.slice(0, 10)) {
    const li = document.createElement('li');
    const time = new Date(h.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    li.dir = 'auto';
    li.textContent = h.notFound
      ? `${time}  ${h.name} — not found`
      : `${time}  ${h.name}${h.city ? ', ' + h.city : ''} — ${h.approx ? '~' : ''}${h.minutes} min, ${h.km} km`;
    ul.appendChild(li);
  }
})();
