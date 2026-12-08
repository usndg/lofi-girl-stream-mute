# Lofi Girl — Stream Mute

[Русский](README.ru.md) · [Latest release](https://github.com/usndg/lofi-girl-stream-mute/releases/latest)

Mute a YouTube live stream from the Vivaldi toolbar or with a global shortcut. The default channel is [Lofi Girl](https://www.youtube.com/@LofiGirl/). You can change it in the extension settings.

## Install

| Browser | What to download | How to install |
| --- | --- | --- |
| Vivaldi | English or Russian CRX from the [latest release](https://github.com/usndg/lofi-girl-stream-mute/releases/latest) | Open `vivaldi://extensions`, enable **Developer mode**, and drag the CRX onto the page. |
| Chrome on Windows | English or Russian ZIP from the release | Extract the ZIP. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`. |

You can also download **Source code** from the release. Extract the archive and load `extension-en/` for English or `extension/` for Russian. Both folders contain a complete unpacked extension. The two language packages share an extension ID.

## Use

- Click the toolbar icon or press the shortcut to toggle the stream's audio. The suggested shortcut is `Ctrl+Shift+9`. Change it at `vivaldi://extensions/shortcuts` or `chrome://extensions/shortcuts`. Choose **Global** if you want to use it from another app.
- If several matching streams are open, the extension picks the most recently active tab among the streams that are playing. If it finds no live stream, it opens the selected channel's `/streams` page.
- Enable **Auto-pause** in the extension settings to pause a muted stream after 1–180 minutes. After auto-pause, one press resumes playback at the live edge and unmutes the player.
- The toolbar icon shows the playback and audio state. The extension can display feedback on the active page or send a Windows notification when the browser is out of focus.

**Macro keyboard tip:** assign the same shortcut to a programmable key and configure it to send the full chord once per press. For digit shortcuts, use a number-row key such as `9`.

Settings are stored locally. YouTube ads and loading can delay stream detection. Chrome playback and global shortcuts have not been tested end to end.
