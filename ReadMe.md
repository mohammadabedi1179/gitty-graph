<div align="center">

<img src="docs/logo.png" width="84" alt="">

# Gitty Graph

Watch a repository grow from its first commit. Follow a branch out from the main line, pause at a merge, and open the diff that explains it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/grow-night.webp">
  <img src="docs/grow-paper.webp" width="760" alt="A project grows outward as a glowing spiral. Branches leave the main line as colored loops, and most come back.">
</picture>

*A sample garden project in Coil view. Each colored loop follows a branch.*

[Try it locally](#try-it-locally) · [Explore six forms](#six-forms) · [Read the graph](#read-the-graph) · [Privacy](#privacy) · [Build from source](#build-it-yourself)

</div>

## Try it locally

With Git 2.38+, Node.js 20+, and a WebGL 2 browser, you can explore Gitty Graph’s own history in three commands. The browser app and server come built in the checkout.

```sh
git clone https://github.com/mohammadabedi1179/gitty-graph.git
cd gitty-graph
node serve.js .
```

Once the terminal prints the address, [open the graph](http://localhost:5698). Drag the timeline back to the first commit, then select **Grow**. For a larger example, [open the bundled Flask history](http://localhost:5698/?repo=flask) while the server is running.

<details>
<summary><b>Explore a different repository or use another port</b></summary>

From the Gitty Graph checkout, pass the path to a local repository. The optional last argument sets the port.

```sh
node serve.js /path/to/your/repo 8080
```

[Open the graph on port 8080](http://localhost:8080).

</details>

<details>
<summary><b>Install the Linux desktop app</b></summary>

Choose the `.deb` for Debian or Ubuntu, or download the `.AppImage`, mark it executable, and launch it. Open a repository from the start screen or run `gitty-graph /path/to/your/repo`. Each repository opens in its own window. [Download a release](https://github.com/mohammadabedi1179/gitty-graph/releases).

</details>

<details>
<summary><b>Open the graph in VS Code</b></summary>

Install the release’s `.vsix` through **Extensions → … → Install from VSIX**. Open a repository, then click the spiral in Source Control or run **Gitty Graph: Show the Living Graph**. Select a changed file to open the diff in VS Code’s compare view. [Download a release](https://github.com/mohammadabedi1179/gitty-graph/releases).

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

## Read the graph

<details>
<summary><b>Two branches meet at a red knot. What would happen if you merged them?</b></summary>

![Merge forecast showing a red knot between two branches and three conflicting files](docs/forecast.webp)

The knot marks a predicted conflict. Open the forecast to see which files would need attention. Gitty Graph computes the result against the current branch tips and leaves your working tree untouched.

</details>

<details>
<summary><b>A branch has merged. How much of its work is still in the project?</b></summary>

![A selected branch with its contributors, status and commit list](docs/branch.webp)

Select the branch to see its contributors and commits. Open **What survived** to see which commits still account for lines in the current code. Open an individual commit to inspect its changes.

</details>

### Find your way around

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
