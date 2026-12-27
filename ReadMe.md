# Git Graph Ideas

See a git repository as a living thing. Branches, commits and merges become an animated picture you can explore, search and act on.

![One made-up project drawn in all six forms](docs/forms.png)

*The same made-up project in all six forms.*

## Start

You need Python 3, a recent git (2.38 or newer) and a browser with WebGL 2. There is nothing to install or build: the finished page is already in the repo.

```
git clone https://github.com/mohammadabedi1179/git-graph-ideas
cd git-graph-ideas
python3 serve.py /path/to/your/repo
```

Then open http://localhost:5698. To use another port, add it at the end: `python3 serve.py /path/to/your/repo 8080`.

The branch you are on when you start becomes the main line of the picture.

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
python3 serve.py --gitlab-token /path/to/your/repo
```

It asks for the token and saves it under `~/.config/git-graph`, in a file only you can read.

## Summaries by Claude (optional)

If [Claude Code](https://claude.com/claude-code) is installed and signed in, each branch gets a **Summarize with Claude** button. A click sends that branch's commit messages and file names to Claude, but no code.

## Privacy

- The page is only reachable from your own computer.
- Nothing leaves it unless you connect GitLab or ask for a summary.
- The app writes what it learns about your repo to `history.json`, `notes/` and `summaries/` in this folder. They can hold private details, so git ignores them. Keep it that way if you share your copy.

## Files

| File | Job |
|---|---|
| `serve.py` | The local server |
| `build.py` | Reads the history and works out which branch each commit belongs to |
| `actions.py` | Branch buttons, GitLab and summaries |
| `src/` | The page, written in TypeScript |
| `src/forms/` | The forms, one file each (the coil is in `src/geometry.ts` and `src/scene.ts`) |
| `src/draw/` | Labels and marks drawn on top of the picture |
| `src/cards/` | The cards that open when you click something |
| `src/types.ts` | What every piece of data looks like |
| `app.js` | The finished page script, built from `src/`. Do not edit it by hand |
| `flask.json` | The public history of [Flask](https://github.com/pallets/flask), as a large example at `/?repo=flask` |

## Changing the page

You only need this to change the page itself. It needs [Node.js](https://nodejs.org).

```sh
npm install      # once
npm run build    # check the types, then build app.js
npm run format   # tidy the code
```

Reload the browser to see the change. Commit `app.js` together with your changes in `src/`, so others can still run the page without building it.

## License

[MIT](LICENSE)
