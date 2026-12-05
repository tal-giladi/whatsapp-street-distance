// Shared settings, stored only in this browser (chrome.storage.local).
export const DEFAULTS = {
  chats: '',                 // chat names to watch, one per line, exactly as WhatsApp shows them
  homeMode: 'address',       // 'address' = fixed place, 'current' = this computer's location at the time of the message
  home: null,                // { lat, lon, label }
  city: '',                  // preferred city, e.g. "בני ברק" — most addresses are looked up there first
  travelMode: 'pedestrian',  // pedestrian | bicycle | motorcycle | auto
  provider: 'none',          // none | anthropic | openai
  anthropicKey: '',
  anthropicModel: 'claude-haiku-5-5',
  openaiKey: '',
  openaiModel: 'gpt-5-mini'
};

export async function getSettings() {
  const s = await chrome.storage.local.get(Object.keys(DEFAULTS));
  return { ...DEFAULTS, ...s };
}

export const MODE_LABEL = {
  pedestrian: 'walking',
  bicycle: 'cycling',
  motorcycle: 'motorcycle',
  auto: 'driving'
};
