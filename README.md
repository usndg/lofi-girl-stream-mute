# Lofi Girl — Stream Mute

[Русский](README.ru.md)

A desktop Vivaldi extension that controls the sound of a YouTube live stream with a global keyboard shortcut. It defaults to [Lofi Girl](https://www.youtube.com/@LofiGirl/). You can select a different channel in the extension settings.

## What it does

- Toggle the stream's audio from the toolbar or with a configurable shortcut. The default shortcut is `Ctrl+Shift+9`.
- If several matching streams are open, the extension selects the most recently active tab among the streams that are playing. If no live stream is found, it opens the selected channel's `/streams` page.
- Optionally pause a muted stream after 1–180 minutes. After auto-pause, one press skips to the live edge, resumes playback, and unmutes the stream. Auto-pause is off by default.
- See playback and audio status in the toolbar icon and tooltip. The extension can show feedback on the active page or send a Windows notification when Vivaldi is out of focus.

## Install

1. Download the English or Russian CRX from the [latest release](https://github.com/usndg/lofi-girl-stream-mute/releases/latest).
2. Open `vivaldi://extensions`, enable **Developer mode**, and drag the CRX onto the page.
3. Open the extension's options from its toolbar context menu. To change the shortcut, open `vivaldi://extensions/shortcuts`. Select **Global** if you want to use it from another app.

**Chrome on Windows:** download an unpacked ZIP from the [latest release](https://github.com/usndg/lofi-girl-stream-mute/releases/latest) and extract it. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the folder containing `manifest.json`. The CRX is for Vivaldi.

To load from source, download and extract the repository ZIP. In `vivaldi://extensions`, click **Load unpacked** and select the `extension` folder containing `manifest.json`.

## Macro keyboards

If you use a macro keyboard or a programmable keypad, assign the same shortcut you configured in Vivaldi to one key. Configure it to send the full chord once per press. For digit shortcuts, use a number-row key such as `9`. The shortcut can then control the stream while you work in another app, as long as Vivaldi is running and the shortcut is global.

## Notes

Settings are stored locally. The extension uses the desktop YouTube player to identify the live stream, so identification can be delayed during loading or ads. System notifications follow Windows notification settings.
