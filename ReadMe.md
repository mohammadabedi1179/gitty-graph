<div align="center">

<img src="docs/logo.png" width="84" alt="">

# Gitty Graph

**Your git history, grown as a living picture.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/grow-night.webp">
  <img src="docs/grow-paper.webp" width="760" alt="A project grows outward as a glowing spiral. Branches leave the main line as colored loops, and most come back.">
</picture>

[Get it](#get-it) · [Six forms](#six-forms) · [What it can tell you](#what-it-can-tell-you) · [Privacy](#privacy) · [Languages](#languages) · [Build it](#build-it-yourself)

[![Runs on Linux, in VS Code and in the browser](https://img.shields.io/badge/runs_on-Linux_%C2%B7_VS_Code_%C2%B7_browser-35b5ac)](#get-it)
[![License: MIT](https://img.shields.io/badge/license-MIT-d98a45)](LICENSE)

</div>

Most git graphs are a wall of lines and dots. This one is a creature. Your main line grows outward from its first commit, branches bloom from it, and merges bring them home. You can watch a whole project grow in a few seconds, then stop anywhere and look closer.

It's also a real tool. It warns you about merge conflicts before they happen, shows which code survived, and lets you switch, merge and clean up branches.

*The picture above is a made-up garden project. Yours will look different, because its shape comes from your own history.*

## Get it

| | How |
|---|---|
| **Linux app** | Download it from the [releases page](https://github.com/mohammadabedi1179/gitty-graph/releases): the `.deb` for Ubuntu and Debian, or the `.AppImage` for other systems |
| **VS Code** | Download the `.vsix` from the [same page](https://github.com/mohammadabedi1179/gitty-graph/releases). In the Extensions view, open the menu and choose **Install from VSIX** |
| **Your browser** | Run the three lines below. There is nothing to install or build |

```sh
git clone https://github.com/mohammadabedi1179/gitty-graph
cd gitty-graph
node serve.js /path/to/your/repo
```

Then open http://localhost:5698.

You need git 2.38 or newer. The browser version also needs [Node.js](https://nodejs.org) 20 or newer.

<details>
<summary>More about each version</summary>

- **Linux app:** it has a start screen, recent repos and a window for each repo. You can also start it with a folder: `gitty-graph /path/to/your/repo`.
- **VS Code:** click the spiral at the top of the Source Control view, or run **Gitty Graph: Show the Living Graph** from the Command Palette. It follows your light or dark theme and opens changes in VS Code's own compare view. So far it has only been tested on Linux.
- **Browser:** it needs WebGL 2, which current browsers have. To use another port, add it at the end: `node serve.js /path/to/your/repo 8080`.
- **Mac app:** the code is here, but nobody has tested it yet.
- Each version keeps its own notes and summaries.

</details>

## Six forms

These previews show the same project. Select an image for a closer look. With the local server running on port 5698, select a form name to open your repository in that view.

<table>
  <tr>
    <td width="33%"><a href="docs/coil.webp"><img src="docs/coil.webp" alt="Coil"></a><br><b><a href="http://localhost:5698/#coil">Coil</a></b><br>Time grows outward from the center. Branches loop away from the main line and back.</td>
    <td width="33%"><a href="docs/vine.webp"><img src="docs/vine.webp" alt="Vine"></a><br><b><a href="http://localhost:5698/#vine">Vine</a></b><br>Each scroll is a branch, and each leaf is a commit.</td>
    <td width="33%"><a href="docs/neurons.webp"><img src="docs/neurons.webp" alt="Neurons"></a><br><b><a href="http://localhost:5698/#neurons">Neurons</a></b><br>Each cell is a branch, and each dendrite is a commit.</td>
  </tr>
  <tr>
    <td><a href="docs/flower.webp"><img src="docs/flower.webp" alt="Flower"></a><br><b><a href="http://localhost:5698/#flower">Flower</a></b><br>Petals open clockwise in the order the branches began.</td>
    <td><a href="docs/jellyfish.webp"><img src="docs/jellyfish.webp" alt="Jellyfish"></a><br><b><a href="http://localhost:5698/#jellyfish">Jellyfish</a></b><br>Each creature is a branch, and each tentacle is a commit.</td>
    <td><a href="docs/aurora.webp"><img src="docs/aurora.webp" alt="Aurora"></a><br><b><a href="http://localhost:5698/#aurora">Aurora</a></b><br>Time runs left to right, in curtains of light.</td>
  </tr>
</table>

Every form comes in two looks: **Night**, which glows, and **Paper**, which looks like ink.

## What it can tell you

### Will these branches conflict?

The merge forecast tries your branches against each other without touching your files. A red knot shows where two of them would clash today, and the card lists the files.

![Two branches joined by a red knot, with the three files that would conflict](docs/forecast.webp)

### What happened on this branch?

Click any branch to light it up. You see who worked on it, whether it's finished, how much of its code is still in use, and every commit with its changes.

![One branch lit up, with its people, state and commits](docs/branch.webp)

### And more

| Question | Where to look |
|---|---|
| What am I in the middle of? | Your current commit has a heartbeat, and uncommitted work is a bud beside it |
| What changed since yesterday? | **Since you last looked** lists it, and new commits grow in while you watch |
| Where has this file been? | Search for a file to see its path through every commit that touched it |
| Which code survived? | **What survived** shows which commits still live in the code |
| How do these two points differ? | **Compare** any two commits or branches |
| Which branches can go? | **Safe to delete** lists the ones already merged |
| What makes this repo so big? | **The heaviest files** |

You can also color commits by part of the project, see when the work happened and who did it, and pin your own notes to commits.

## Safe with your branches

You can switch, merge and delete branches right from the picture. It asks first each time, and never forces or pushes.

- **Switch:** stops if it would overwrite uncommitted work.
- **Merge:** needs tracked files to be committed or stashed, and is undone if it conflicts.
- **Delete:** only works on branches already contained in the main line. You can undo it until the app restarts.

## Privacy

- The app has no account and no tracking. The browser version can only be reached from your own computer, and the other two open no port at all.
- Nothing leaves your computer unless you connect GitLab or ask for a summary.
- The browser version keeps your notes and summaries in `notes/` and `summaries/` in its own folder. They can hold private details, so git ignores them. Keep it that way if you share your copy.

## Optional extras

<details>
<summary><b>GitLab:</b> merge requests and test results</summary>

Make an access token with only the `read_api` permission. In the Linux app and VS Code, click **Connect GitLab** and paste it there. For the browser version, run:

```sh
node serve.js --gitlab-token /path/to/your/repo
```

The token is saved in a file only you can read, and sent only to your GitLab server.

</details>

<details>
<summary><b>Claude:</b> a short summary of any branch</summary>

If [Claude Code](https://claude.com/claude-code) is installed and signed in, each branch gets a **Summarize with Claude** button. A click sends that branch's commit messages and file names to Claude, but no code.

</details>

## Good to know

**How does it know which branch a commit was made on?** Git doesn't record that. The app works it out from git's log on your computer, and in a fresh clone from merges and branch names. Work that was squashed shows as part of the main line.

**Which branch is the main line?** The one you are on when you open the repo.

**Does it work for big projects?** Yes. It has been tried on Redis, with more than 21,000 commits, which opened in about 8 seconds. When there are many branches, the 24 most important ones get a name. Smaller ones take the color of the branch they joined, and you can still search for them.

**Want to try a big one right away?** Start the browser version and open http://localhost:5698/?repo=flask to see the history of [Flask](https://github.com/pallets/flask).

## Languages

| Language | Role in Gitty Graph | Source |
| --- | --- | --- |
| **TypeScript** | Reads Git history, lays out the graph, and connects the shared interface to the browser, Electron, and VS Code. | [Git core](core/) · [Graph](src/) · [Desktop](desktop/) · [Extension](vscode/extension.ts) |
| **GLSL ES 3.00** | Runs on the GPU to draw the graph with WebGL 2. | [Shaders](src/shaders.ts) |
| **HTML and CSS** | Define the graph controls, Night and Paper themes, and desktop repository picker. | [Graph interface](index.html) · [Desktop start screen](desktop/start.html) |
| **JavaScript** | The browser and Node.js run the bundled application. The desktop packaging configuration and smoke test also use JavaScript. | [Browser bundle](app.js) · [Local server](serve.js) · [Packaging](desktop/builder.cjs) · [Smoke test](desktop/test.mjs) |

## Build it yourself

You only need this to change the app. It takes Node.js 22.12 or newer.

```sh
npm ci                   # install the locked dependencies
npm run build            # check the types, then build the page and the server
npm run desktop          # build, then start the desktop app
npm run package:desktop  # make the .deb and .AppImage in desktop/out/
npm run package:vscode   # make gitty-graph.vsix
npm run format           # tidy the code
```

After rebuilding, reload the browser for changes in `src/` or restart the app for changes in `core/`. Commit `app.js` and `serve.js` together with your changes, so others can run the app without building it.

<details>
<summary>What is where</summary>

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

</details>

Found a bug, or thought of a seventh form? [Open an issue](https://github.com/mohammadabedi1179/gitty-graph/issues).

## License

[MIT](LICENSE)
