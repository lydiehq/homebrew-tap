# Lydie for Homebrew

```sh
brew install --cask lydiehq/tap/lydie
```

[Lydie](https://lydie.co) is a writing app for notes, documents and databases, in a folder of
Markdown files on your computer or in the cloud. This tap installs the signed and notarised Mac app
from [Lydie's releases](https://github.com/lydiehq/lydie/releases), and the app updates itself after
that.

The cask follows the newest published release with signed disk images: a workflow checks every
hour (`.github/workflows/update.yml`, `scripts/update-cask.ts`).
