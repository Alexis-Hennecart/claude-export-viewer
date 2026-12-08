# Claude Export Viewer

Claude Export Viewer is a desktop app for reading Claude conversation exports locally. Open the export, find a conversation by title or message text, and save that conversation as TXT or Markdown.

The interface defaults to English and supports French and Spanish. The first launch follows the operating system's theme by default. Messages retain their order from the export. Markdown headings, lists, tables, and code blocks render directly in the conversation.

## Open an export

1. Extract the archive from Claude if it arrived as a ZIP.
2. Open the app and select `conversations.json`, or drop the file onto the window.
3. Pick a conversation from the sidebar. Use **Exporter TXT** or **Exporter MD** to save just that chat.

## Preferences

On first launch, choose a language, acknowledge the export limitations, and choose a theme. The gear opens Settings, and the sun or moon in the toolbar switches between light and dark. Language and theme changes apply immediately and are saved locally, along with the first-run acknowledgment.

## Export limitations

Messages you sent or received can be incomplete, missing, or look different from the original chat. The app reads the archive in memory. It has no account, analytics, or automatic updates. The viewer renders the conversation text available in the JSON. Original attachments, interactive artifacts, and account data are outside its scope.

## Desktop packages

The **Build desktop packages** workflow provides packages under **Actions** on GitHub.

| Platform | Architecture | Package |
| --- | --- | --- |
| Windows 11 | x64 | NSIS installer or portable ZIP |
| Linux | x64 | AppImage |
| macOS | Apple Silicon and Intel | ZIP with the app bundle |

For the Windows portable build, extract the entire ZIP and run the executable inside. The Windows builds and Linux AppImage are unsigned. The macOS builds are ad hoc signed for local testing and are not notarized. macOS may block a downloaded copy. Building directly from the source is an alternative for development. On Linux, make the AppImage executable before opening it. Some distributions require FUSE 2 to mount it.

## Develop locally

Use Node.js 24 and npm.

```sh
npm ci
npm start
```

```sh
npm test
npm run dist
```

`npm run dist` builds for the current host and writes the result to `dist/`. The GitHub workflow builds on the target operating systems.

The standalone reader's archive parser and interface run in an Electron renderer with sandboxing. The desktop process opens the window and restricts navigation and network requests. Markdown is sanitized before insertion into the document, and links and media do not load external content.

Use fictional conversation data for tests and issues. Keep actual conversation exports and credentials outside the repository.

## Publish the repository

The repository uses `main`. From its root, with the GitHub CLI signed in to your account, run:

```sh
gh repo create claude-export-viewer --public --source=. --remote=origin --push
```

GitHub Actions starts the first desktop builds after the push.

## License

MIT. This independent project is not affiliated with Anthropic.
