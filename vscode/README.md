# Git Graph Ideas

See your repository as a living thing. Branches, commits and merges become an animated picture you can explore, search and act on, right next to your code.

![One made-up project drawn in all six forms](https://raw.githubusercontent.com/mohammadabedi1179/git-graph-ideas/main/docs/forms.png)

## Start

Open a folder with a git repo. Then click the spiral at the top of the Source Control view, or run **Git Graph Ideas: Show the Living Graph** from the Command Palette.

## What you can do

- **Six forms:** Coil, Vine, Neurons, Flower, Jellyfish and Aurora.
- **Live state:** uncommitted work, unpushed commits and new commits appear on their own.
- **Changes:** open any file of any commit in VS Code's own compare view.
- **Merge forecast:** which branches would conflict today, and in which files.
- **More:** follow a file, compare two points, see what code survived, find heavy files, and pin notes to commits.
- **Branches:** switch, merge and delete finished branches. It asks first each time, and never forces or pushes.
- **GitLab (optional):** merge requests and test results. Run **Git Graph Ideas: Connect GitLab**.

It follows your light or dark theme.

## Needs

Git 2.38 or newer. It also works over SSH, in WSL and in containers.

## Privacy

It opens no port, and nothing leaves your computer unless you connect GitLab or ask Claude for a summary. Notes and summaries stay in VS Code's own storage, so they are separate from the browser version's.
