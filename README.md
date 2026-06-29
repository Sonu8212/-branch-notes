# Branch Notes

> **Private sticky notes attached to each git branch — auto-shows when you switch branches. Invisible to git.**

[![Version](https://img.shields.io/visual-studio-marketplace/v/sonu8212.branch-notes?color=blue&label=VS%20Code%20Marketplace)](https://marketplace.visualstudio.com/items?itemName=sonu8212.branch-notes)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/sonu8212.branch-notes)](https://marketplace.visualstudio.com/items?itemName=sonu8212.branch-notes)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## The Problem

You switch branches constantly. And every time you come back to a branch you forget:

- Where you left off
- What's broken
- What still needs testing
- Why you made that last commit

There's no tool that remembers this for you — until now.

---

## The Solution

Branch Notes lets you write private notes tied to each branch. Switch away and come back — your note is right there waiting.

![Branch Notes in action](https://raw.githubusercontent.com/Sonu8212/branch-notes/main/images/screenshot.png)

---

## Features

- 📝 **Per-branch notes** — each branch has its own private note
- 🔔 **Auto popup on branch switch** — instantly reminded of what you were doing
- 💾 **Auto-save** — saves as you type, no manual save needed
- 📊 **Status bar preview** — see your note summary at the bottom of VS Code
- 🔒 **100% private** — stored in `~/.vscode-branch-notes/`, completely outside your repo
- 👻 **Invisible to git** — never committed, never shared with teammates
- ⚡ **Zero config** — works instantly on any git repo

---

## Usage

1. Open any git repository in VS Code
2. Click the **📝 Branch Notes icon** in the activity bar (left sidebar)
3. Type your note — it auto-saves
4. Switch to another branch and come back — your note appears automatically

---

## How It Works

```
feat/auth     → "Left off at JWT middleware, need to test edge cases"
feat/payment  → "Stripe webhook broken, check logs first"
main          → "Don't push directly — always PR"
```

When you switch back to `feat/auth`, a popup appears:

> 📝 Branch Notes — feat/auth
> **Open Note** | Dismiss

---

## Settings

| Setting | Default | Description |
|---|---|---|
| `branchNotes.showOnSwitch` | `true` | Show popup when switching to a branch that has a note |

---

## Where Are Notes Stored?

Notes are stored in `~/.vscode-branch-notes/` on your machine — completely outside your repository. They are never committed to git and never visible to your teammates.

---

## License

MIT © [Sonu](https://github.com/Sonu8212)
