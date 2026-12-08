The TLDW (“Too Long; Didn't Watch”) extension allows you to summarize YouTube videos using an AI service, in one click.

<p align="center"><img src="srcs/icons/icon.svg" alt="TLDW logo" width="150"></p>

## Install
Get the file for your browser from the latest release on the [releases page](https://github.com/mouahrara/TLDW/releases):
- **Firefox**: download `tldw-<version>.xpi`, open `about:addons`, click the gear icon, then **Install Add-on From File** and select it.
- **Chromium on Linux**: download `<identifier>.json`, copy it into `/usr/share/chromium/extensions/` (requires `sudo`), then restart the browser.
- **Chromium on Windows and macOS**: download and unzip `tldw-<version>.zip` into a folder you'll keep, open `chrome://extensions`, enable **Developer mode**, then click **Load unpacked** and select that folder.

> [!NOTE]
> TLDW updates itself, except on Chromium for Windows and macOS. There, **Developer mode** must stay enabled, and updating requires replacing the content of the folder with the new version, then reloading the extension.

## How to use
Click the **TLDW** button on a video thumbnail or below a video: your AI service opens in a new tab with the summary request already sent. You can change the AI service (Gemini, ChatGPT or Claude), the extension's language and the prompt in the settings.

## Development
This project requires [Node.js](https://nodejs.org).
```bash
npm install
npm run start:firefox # or: npm run start:chromium
```

### Adding an AI service
Create `srcs/Adapters/<Name>.ts` exporting an `Adapter`, then add it to `srcs/Adapters/Registry.ts`.

| Property                   | Description                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `id`                       | Unique identifier                                                                                      |
| `name`                     | Display name                                                                                           |
| `origin`                   | Website of the service                                                                                 |
| `url`                      | Address of a new chat, private if possible                                                             |
| `fallbackUrl` (optional)   | Address to use when `url` requires an account                                                          |
| `composer`                 | CSS selectors for the text field, tried in order                                                       |
| `sendButton`               | CSS selectors for the send button, tried in order                                                      |
| `insertion`                | Methods for inserting the prompt, tried in order: `value` (text area), `paste` or `type` (rich editor) |
| `maxTokens`                | Maximum prompt length in tokens, based on the most limited plan and leaving room for the answer        |
| `isSignInPage` (optional)  | Detects a sign-in page                                                                                 |
| `enablePrivate` (optional) | Turns on the private chat when `url` alone can't                                                       |

## Accessibility
English and French translations are included, and contributions are welcome. To contribute, please submit a pull request on the [GitHub repository](https://github.com/mouahrara/TLDW/pulls).

To add a language, copy `srcs/_locales/en/messages.json` to `srcs/_locales/<code>/messages.json` and translate the `message` values, keeping `$NAME$` and the `{...}` variables as they are.

## Compatibility
TLDW is compatible with Firefox 140+ and Chromium-based browsers 120+, on desktop.

## Frequently Asked Questions
- **Why is the button greyed out?**\
The video has no transcript, so there is nothing to summarize.
- **What language is the summary in?**\
In the language of your browser.
- **Are very long videos supported?**\
Yes. When a transcript is too long for the AI service, it is trimmed evenly throughout, keeping the beginning and end intact.
- **Do I need an API key or a subscription?**\
No. TLDW uses the AI service's website, with your account if you're signed in. Claude requires an account (a free one is enough).
- **Is my data collected?**\
No, TLDW doesn't collect any data. The video's title, description and transcript only go to the AI service you chose. TLDW asks for a temporary chat. If none is available (usually because you're not signed in), a regular chat is used.
- **The request isn't sent. What should I do?**\
Check that you're signed in to the AI service. If it still fails, enable **Copy only** in the settings to paste the prompt yourself, and [report the issue](https://github.com/mouahrara/TLDW/issues).

## See also
- [Release notes](https://github.com/mouahrara/TLDW/releases)
