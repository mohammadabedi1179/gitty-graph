# Git Graph Ideas

See a git repository as a living thing. Branches, commits and merges become an animated picture you can explore, search and act on.

![One made-up project drawn in all six forms](docs/forms.png)

*The same made-up project in all six forms.*

## Start

You need [Node.js](https://nodejs.org) 20 or newer, a recent git (2.38 or newer) and a browser with WebGL 2. There is nothing else to install or build: the finished app is already in the repo.

```
git clone https://github.com/mohammadabedi1179/git-graph-ideas
cd git-graph-ideas
node serve.js /path/to/your/repo
```

Then open http://localhost:5698. To use another port, add it at the end: `node serve.js /path/to/your/repo 8080`.

The branch you are on when you start becomes the main line of the picture.

Git does not record which branch a commit was made on. The app works it out from git's log on your computer, and in a fresh clone from merges and branch names. A project with many branches shows the 24 most important ones by name. Smaller ones take the color of the branch they joined, and you can still search for them.

## In VS Code

The same app also runs in a VS Code tab, on Linux, Mac and Windows. It isn't in the VS Code Marketplace yet, so build it once:

```sh
npm install
npm run package:vscode
code --install-extension git-graph-ideas.vsix
```

Then open a folder with a git repo and click the spiral at the top of the Source Control view, or run **Git Graph Ideas: Show the Living Graph** from the Command Palette. It needs no port, follows your light or dark theme, and opens changes in VS Code's own compare view. Notes and summaries are kept separately from the browser version's.

## As a desktop app

The same app also runs in its own window on Linux and Mac, with a start screen, recent repos and a menu. There are no downloads yet, so build it on the kind of computer you want it for. This needs Node.js 22.12 or newer:

```sh
npm install
npm run package:desktop
```

The finished app is in `desktop/out/`:

- **Linux:** install the `.deb` on Ubuntu or Debian. On other systems, make the `.AppImage` executable and run it.
- **Mac:** open the `.dmg`. The app isn't registered with Apple, so a copy you download is blocked the first time. To allow it, go to System Settings, Privacy & Security, and choose Open Anyway.

You can also start it with a folder: `git-graph-ideas /path/to/your/repo`. Notes and summaries are kept separately from the browser version's.

## Six forms

| Form | How to read it |
|---|---|
| **Coil** | Time grows outward from the center. Each pod is a branch, and loops left the main line. |
| **Vine** | Each scroll is a branch, and each leaf is a commit. |
| **Neurons** | Each cell is a branch, and each dendrite is a commit. |
| **Flower** | Petals open clockwise in the order the branches began. |
| **Jellyfish** | Each creature is a branch, and each tentacle is a commit. |
| **Aurora** | Time runs left to right, in curtains of light. |

## What it shows

- **Live state:** your current commit has a heartbeat, uncommitted work is a bud beside it, and new commits grow in on their own.
- **Commits:** size, files and the changes themselves.
- **Follow a file:** search for a file to see its path through every commit that touched it.
- **Merge forecast:** which branches would conflict today, and in which files.
- **What survived:** which commits still live in the code, and which were rewritten.
- **Areas:** color commits by part of the project.
- **Compare:** every file that differs between two commits or branches.
- **Since you last looked:** what changed since your last visit.
- **Also:** heaviest files, busiest file, activity by day and hour, people, and your own notes on commits.

There is a Night and a Paper look.

## Changing branches

You can switch, merge and delete branches from the page. It asks first each time, and nothing is forced or pushed.

- A switch stops if it would overwrite uncommitted work.
- A merge needs tracked files to be committed or stashed, and is undone if it conflicts.
- Only branches already contained in the main line can be deleted. You can undo that until the app restarts.

## Merge requests and test results (optional)

This works with GitLab. Make an access token with only the `read_api` permission, then run:

```
node serve.js --gitlab-token /path/to/your/repo
```

It asks for the token and saves it under `~/.config/git-graph`, in a file only you can read.

## Summaries by Claude (optional)

If [Claude Code](https://claude.com/claude-code) is installed and signed in, each branch gets a **Summarize with Claude** button. A click sends that branch's commit messages and file names to Claude, but no code.

## Privacy

- The page is only reachable from your own computer.
- Nothing leaves it unless you connect GitLab or ask for a summary.
- The app keeps your notes and summaries in `notes/` and `summaries/` in this folder. They can hold private details, so git ignores them. Keep it that way if you share your copy.

## Files

| File | Job |
|---|---|
| `core/` | Reads the repo and changes branches, written in TypeScript |
| `core/history.ts` | Works out which branch each commit belongs to |
| `core/facts.ts` | Merge forecast, what survived, heaviest files |
| `core/branches.ts` | The branch buttons and their safety checks |
| `core/repo.ts` | One open repo: everything the page can ask for |
| `core/answer.ts` | Answers the page's questions, for the server, VS Code and the desktop app |
| `core/serve.ts` | The local server |
| `src/` | The page, written in TypeScript |
| `src/forms/` | The forms, one file each (the coil is in `src/geometry.ts` and `src/scene.ts`) |
| `src/draw/` | Labels and marks drawn on top of the picture |
| `src/cards/` | The cards that open when you click something |
| `src/host.ts` | Talks to the local server, VS Code or the desktop app |
| `src/types.ts` | What every piece of data looks like |
| `vscode/` | The VS Code extension |
| `desktop/` | The desktop app, and `test.mjs`, which tries out a finished one |
| `app.js`, `serve.js` | The finished page and server, built from `src/` and `core/`. Do not edit them by hand |
| `flask.json` | The public history of [Flask](https://github.com/pallets/flask), as a large example at `/?repo=flask` |

## Changing the app

You only need this to change the app itself.

```sh
npm install      # once
npm run build    # check the types, then build app.js and serve.js
npm run desktop  # build, then start the desktop app
npm run format   # tidy the code
```

Reload the browser to see a change in `src/`, and restart the app to see one in `core/`. Commit `app.js` and `serve.js` together with your changes, so others can run the app without building it.

## License

[MIT](LICENSE)
