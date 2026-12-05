<div align="center">

<img src="extension/icons/icon128.png" width="96" alt="Street Distance icon">

# Street Distance for WhatsApp Web

**A call comes in on WhatsApp. One second later you know how far it is.**

A free Chrome extension for EMTs, paramedics and first-responder volunteers who get their calls through WhatsApp groups.

[Install](#-install) · [How it works](#-how-it-works) · [Privacy](#-privacy) · [FAQ](#-faq) · [עברית](#-בעברית)

</div>

---

## 🚑 Why this exists

Many volunteer and community emergency services dispatch calls in a WhatsApp group:

> **הר סיני פינת עוזיאל, ק.2 — חשש לנפילה**

Today you copy the address, open Waze or Google Maps, paste it, wait, and only then know whether you're the closest responder. Those seconds count.

**Street Distance does that for you.** It watches the dispatch chat in WhatsApp Web, and as soon as a call arrives it pops up:

```
📍 הר סיני פינת עוזיאל — בני ברק
   4 min by motorcycle, 1.6 km
```

No copying, no pasting, no switching apps. You decide straight away whether to go.

## ✨ What it does

- **Watches only the chats you choose**, such as your dispatch group. Other chats are ignored.
- **Finds the address in the message**, even messy dispatch text with floor and apartment numbers (`ק.3 ד.9`), call types, phone numbers or mentions.
- **Understands corners.** `X פינת Y` is treated as one place, where the two streets meet.
- **Prefers your city.** Most calls are local, so it looks there first.
- **Calculates real travel time**, not straight-line distance: walking, bicycle, motorcycle/ambucycle or car.
- **From home or from wherever you are.** Use a fixed address, or this computer's current location.
- **Keeps a short history** of recent calls in the toolbar button.

## 💚 Free. Really.

This is a **free, open-source community tool**, not a company and not a service:

- No account, no sign-up, no subscription, no ads.
- **No server.** Everything runs inside your own browser. Nobody behind this project receives, stores or sees your messages, your location or anything else.
- Address search and routing use free, open [OpenStreetMap](https://www.openstreetmap.org) services.
- AI is **optional** and uses **your own** key. You pay the AI company directly, and it costs very little. Without a key, built-in text rules do the job for free.

It isn't affiliated with WhatsApp, Meta, Magen David Adom, United Hatzalah or any emergency organization.

## 📥 Install

> A Chrome Web Store listing is planned. Until then, install it in two minutes:

1. **Download** this repository: green **Code** button → **Download ZIP**, then unzip it.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `extension` folder inside what you unzipped.
5. The settings page opens automatically. Then:
   - Type the **exact name of your dispatch chat** as it appears in WhatsApp.
   - Type **your address** and press **Find**, or choose **current location**.
   - Pick your **city** and **how you travel**.
   - Press **Save**, then **Test with a sample message**.
6. Open (or reload) [web.whatsapp.com](https://web.whatsapp.com) and leave it open.

That's it. Click the 📍 icon in Chrome's toolbar any time to check that your chat is being watched.

> Works in Chrome, Edge, Brave and other Chromium browsers. WhatsApp Web must be open in a tab; it doesn't need to be the active tab.

## 🧠 Optional: AI for messier messages

The free rules handle typical dispatch messages well. If your group writes in unusual ways, let an AI read the address:

| Option | What you need | Cost |
|---|---|---|
| **Free rules** (default) | Nothing | Free |
| **Claude** (Anthropic) | An API key from [console.anthropic.com](https://console.anthropic.com) | A fraction of a cent per message |
| **OpenAI** | An API key from [platform.openai.com](https://platform.openai.com) | A fraction of a cent per message |

Your key is stored only in your browser and sent only to the provider you chose. Chrome asks your permission before the extension can contact that provider.

## ⚙️ How it works

```mermaid
flowchart LR
    A[New message in your<br/>dispatch chat] --> B[Find the address<br/>free rules or your AI]
    B --> C[Find it on the map<br/>OpenStreetMap]
    C --> D[Travel time from you<br/>Valhalla routing]
    D --> E[📍 Pop-up<br/>4 min, 1.6 km]
```

1. **Watch:** the extension reads new incoming messages from your chosen chats in the WhatsApp Web tab. It doesn't send, change or delete anything.
2. **Read:** it pulls out the street, house number or corner.
3. **Locate:** it searches [Nominatim](https://nominatim.org) (OpenStreetMap), your city first.
4. **Route:** it asks [Valhalla](https://valhalla1.openstreetmap.de) for the travel time from your location.
5. **Notify:** a Chrome pop-up shows the result, usually within 1–3 seconds.

## 🔒 Privacy

| Data | Where it goes |
|---|---|
| Your WhatsApp messages | Stay in your browser. Only with AI turned on is the text of a dispatch message sent to the provider *you* chose. |
| Street names found in messages | OpenStreetMap's address search |
| Your location / address | OpenStreetMap routing, only as start coordinates |
| Your settings and API key | Your browser only (`chrome.storage.local`) |
| Anything to the authors of this project | **Nothing, ever** |

Full details: [PRIVACY.md](PRIVACY.md).

## ⚠️ Important

- **Times are estimates.** They come from OpenStreetMap data and **don't include live traffic**, closed roads or building access. Use them to decide quickly, not as navigation.
- **Never rely on it alone.** Always follow your organization's dispatch procedures. If the extension misses a message or misreads an address, the call is still yours to read.
- WhatsApp sometimes changes its website. If calls stop popping up, check for an update here.
- The free map services are run by volunteers with fair-use limits. Please don't use this to process large volumes of messages.

## ❓ FAQ

**Do I need to keep WhatsApp Web open?**
Yes, in any tab of Chrome. The chat itself doesn't need to be open.

**Does it work on my phone?**
No. It's a desktop Chrome extension, built for responders who keep WhatsApp Web open at home, in the car or at a station.

**Can I watch more than one group?**
Yes. Put one chat name per line in settings.

**It says "not found".**
The street may be spelled differently on the map. Set your city in settings, or turn on the optional AI, which is better with unusual spellings.

**Does it work outside Israel?**
Yes. It works with any language OpenStreetMap knows. The free text rules are tuned for Hebrew dispatch messages, and with AI turned on any language works.

## 🇮🇱 בעברית

**תוסף חינמי לכרום לחובשים, פראמדיקים ומתנדבי הצלה שמקבלים קריאות בקבוצות וואטסאפ.**

ברגע שנכנסת קריאה לקבוצה, התוסף מוצא את הכתובת בהודעה (כולל "פינת", קומה ודירה) ומקפיץ חלון עם הזמן והמרחק ממך: ברגל, באופניים, באופנוע או ברכב. בלי להעתיק לוויז.

- **חינם לגמרי**: בלי הרשמה, בלי שרת ובלי מעקב. הכול רץ בדפדפן שלך.
- **בינה מלאכותית היא רשות**: אפשר להוסיף מפתח Claude או OpenAI משלך, ובלעדיו התוסף עובד עם כללים חינמיים.
- **אין קשר** לוואטסאפ, למד"א, לאיחוד הצלה או לכל ארגון אחר.
- **הזמנים הם הערכה** בלי פקקים. תמיד לפעול לפי נהלי הארגון.

התקנה: מורידים את הקוד (Code ← Download ZIP), פותחים `chrome://extensions`, מפעילים Developer mode, לוחצים Load unpacked ובוחרים את התיקייה `extension`.

## 🤝 Contributing

Issues and pull requests are welcome, especially:
- dispatch messages the free rules get wrong (please remove names, phone numbers and exact house numbers first),
- support for more cities and languages,
- a Firefox version.

Quick check of the text rules: `node tests/extract-test.mjs`

## 📄 License

[MIT](LICENSE). Free to use, change and share.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
