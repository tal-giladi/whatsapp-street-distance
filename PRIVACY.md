# Privacy Policy — Street Distance for WhatsApp Web

_Last updated: December 2026_

Street Distance is a free, open-source browser extension. It has **no server** and its authors **collect no data at all**.

## What the extension reads
- The text of **new incoming messages** in the WhatsApp Web chats **you** list in its settings. Other chats are ignored.
- Your location: either the fixed address you typed in settings, or, if you choose "current location", this computer's location at the moment a message arrives.

## What leaves your browser, and to whom
| Sent to | What | Why |
|---|---|---|
| OpenStreetMap Nominatim (`nominatim.openstreetmap.org`) | Street names found in messages, your city setting, and the home address you search for in settings | To find them on the map |
| Valhalla routing (`valhalla1.openstreetmap.de`) | Start and end coordinates | To calculate travel time |
| Anthropic (`api.anthropic.com`), **only if you turn on Claude** | The text of a message from a watched chat, with your own API key | To read the address |
| OpenAI (`api.openai.com`), **only if you turn on OpenAI** | The text of a message from a watched chat, with your own API key | To read the address |

These services have their own privacy policies. Nothing is sent to the authors of this extension.

## What is stored
In your browser only (`chrome.storage.local`): your settings, your API key if you add one, and the last 30 results shown in the toolbar pop-up. Remove the extension to delete all of it.

## What it never does
It never sends, edits or deletes WhatsApp messages, never reads chats you didn't choose, and never sells, shares or collects data.

## Contact
Open an issue in this repository.
