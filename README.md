# Snowrelay

**A check-in board for neighbors looking out for each other in a winter storm. Download it before the storm and it works without the internet.**

[**Open the site**](https://aarav-nagar.github.io/Snowrelay/)

![The board, with a home that asked for help and has no heat at the top](docs/screenshot.png)

> Snowrelay does not send calls, texts or 911 alerts. In an emergency, call 911.

## What it does

When the power is out, volunteers take turns checking on people. It's easy to lose track of who has been reached. Snowrelay keeps one list, with the most urgent homes at the top. The list lives in one browser. To share it, send the backup file or a printed copy.

- **Most urgent first:** homes that asked for help, then homes with no heat, then people who haven't replied or are due for a check.
- **One tap to update:** checked in, heat off, needs help or no reply.
- **Hand over a shift:** make a plain list for the next volunteer to copy or print. Private notes are left out unless you add them.
- **Save a backup** and load it on another computer.

Press **Load sample storm board** to try it.

## Your privacy

There are no accounts and no server. The list stays in your browser. Use short names like "Blue door" instead of full addresses.

## Run it on your computer

Download this project and open `docs/index.html`. It works offline.

To run the tests you need Node.js 20 or newer:

```sh
npm test
```

## Good to know

It only knows what volunteers type in, so an old update can be wrong.

## Credits

Made by Aarav Nagar for Hackstead: Winterfest 2026, December 19–20, 2026. Aarav decided what it should do, the order of urgency, the privacy defaults and the safety limits.

**AI help:** OpenAI Codex drafted the core logic and first tests. Antigravity (Gemini) built the web page, ran browser tests and wrote the first documentation. Claude Code rewrote this README. Code: [MIT](LICENSE).
