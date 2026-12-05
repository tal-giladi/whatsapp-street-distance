// Hidden page that reads this computer's location for the background worker.
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.target !== 'offscreen' || msg.type !== 'get-position') return;
  navigator.geolocation.getCurrentPosition(
    p => reply({ lat: p.coords.latitude, lon: p.coords.longitude }),
    e => reply({ error: 'Location unavailable: ' + e.message }),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
  return true;
});
