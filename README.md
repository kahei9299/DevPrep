# DevPrep user guide

DevPrep is a local, offline-first workspace for learning programming concepts and practising coding problems. It combines learning paths, coding exercises, practice sessions and spaced repetition. Its coding judge is built on Cojudge.

## Get started

### Requirements

- Git to download the repository.
- Node.js 20.19 or later in the 20.x line, or 22.12 or later, and npm.
- Docker installed and running to run, submit or debug code. You can browse lessons and problems and edit solutions without Docker.
- An internet connection for the initial dependency installation and Docker image downloads. Once the required images are available locally, you can practise offline.

### Download and install

Clone the DevPrep repository, install its dependencies and build the app:

```bash
git clone https://github.com/kahei9299/DevPrep.git
cd DevPrep
npm install
npm run build
```

If you already have this repository, open a terminal in its root directory instead of cloning again. In the existing local workspace, that directory is `devprep/cojudge`. Run the remaining commands in this guide from the repository root.

### Install the macOS desktop launcher

After installing the dependencies and building the app, run:

```bash
./launcher/setup.sh --install
```

This creates `DevPrep.app` and installs it into `~/Applications` without administrator privileges. To create the app in `launcher/` without installing it, run `./launcher/setup.sh` instead.

Open `~/Applications` in Finder and double-click **DevPrep.app**. Drag it to the Dock for quick access. Keep the repository in place: the launcher uses that copy of the app. If you move the repository, rerun `./launcher/setup.sh --install` from its new location.

### Open the desktop app

Open **DevPrep** from your user Applications folder (`~/Applications/DevPrep.app`), Spotlight or the Dock. The launcher starts the local server and opens DevPrep in your browser at [http://localhost:4173](http://localhost:4173). Clicking it again reopens the running app.

The launcher uses this repository and requires Node.js, npm and installed project dependencies. Start Docker when you want to run, submit or debug code. Closing the browser does not stop the server; run `./launcher/devprep-stop.sh` from the project directory to stop it. Startup logs are saved in `launcher/logs/`.

The repository also supports a separate Tauri desktop package, whose packaging configuration still uses the Cojudge name. See [Desktop development and packaging](docs/DESKTOP.md) for that build option.

### Run without the macOS launcher

On any supported development platform, start the development server from the repository root after installing dependencies:

```bash
npm run dev
```

Open the local address printed in the terminal. Stop the server with `Ctrl+C`.

On macOS or Linux, you can alternatively run `./run.sh`. It installs missing dependencies, builds the app if needed, and serves it at [http://localhost:5375](http://localhost:5375) by default. Set `PORT` before running the script to use another port.

### Prepare runtimes for offline use

Download the required Docker images while you are online. You do not need to solve or submit a problem to download them:

1. Start Docker and open DevPrep while connected to the internet.
2. Open any coding problem and select a language you want to use offline.
3. In the execution panel, click the download icon with the **Download runtime** tooltip.
4. Wait until the indicator shows **Local runtime ready**. If it already shows this, the image is available locally.
5. Repeat for each language you want to use.
6. Also select **Java** and download its runtime. DevPrep uses Java to check problem answers, even when your solution is written in another language.

Images are shared across all problems: you download each required image once, not once per problem. You will need another download if an image is deleted or DevPrep changes the required image version. Docker must still be running when you execute code offline.

Without these images, you can read lessons, browse problems and edit code offline, but cannot run or submit solutions that need a missing image. Some debuggers require extra dependencies beyond the language image, so test the debugger while online if you plan to use it offline.

## Find something to study

The home page lists coding problems by study list and group. Select a list, browse the groups or search for a problem, then select its title to open it. The home page also links to **Learn**, **Practice**, **Reviews**, and **Cheatsheets**.

### Learn

Select **Learn** to browse learning paths and open a lesson. Work through its sections and activities, then select **Complete** when you are ready. Lessons can link to related coding problems. Return to the learning paths page to see your progress and lessons due for review.

### Solve a problem

1. Open a problem and read its statement.
2. Choose a programming language and edit the starter code. The editor supports Java, C++, Python, TypeScript, Rust, C#, Go and PHP.
3. Start Docker, then select **Run** to try the sample or custom test cases. Inspect the output and revise your code.
4. Select **Submit** to judge your solution against the problem's tests. Use the debugger when you need to inspect execution.

The editor also offers tabs, a whiteboard and settings for the theme, font, indentation and Vim mode. The playground lets you run code without selecting a problem.

The bundled tests are intended for practice and may not cover every edge case. If preparing for an online judge, test your solution there too when you are online.

### Start a practice session

Select **Practice**, choose a study list and a mode:

- **Sequential:** work through the list in order.
- **Random:** draw problems without repeats until the matching pool is exhausted; filter by difficulty, topic or solved status.
- **Timed:** choose a duration and solve as many problems as you can. You can pause and resume.

Start the session using the button at the bottom of the page. Return to Practice to resume or end an active session.

### Review and reference

Select **Reviews** to see scheduled problems and lessons, including those due now. Open an item to review it and use the available rating controls to record your recall. Select **Cheatsheets** for reference material.

## Your data and backups

DevPrep stores data locally. Browser data includes settings and editor content; learning and review data also uses a SQLite database, `data/devprep.sqlite` by default. Set `DEVPREP_DATA_DIR` to change the database directory.

On the home page, open the menu and select **Export progress** to download a JSON backup of browser progress, or **Import progress** to restore one. Importing changes local data, so export your current progress first if you may need it later. This JSON export is separate from the SQLite database: follow the [SQLite backup and restore guide](docs/maintenance/sqlite-backup-restore.md) to back up that data too. Do not copy the live database file while the server is running; the guide explains safe options.

Optional cloud sync is available through the home page menu when configured. Local use does not require signing in.

## Command line

The inherited Cojudge CLI can also open and judge problems. To install its shell alias on macOS or Linux, run `./install.sh` from the project directory and reload your shell configuration as instructed by the script. On Windows, use `./install.ps1` in PowerShell.

```bash
cojudge list                       # List problem slugs
cojudge init two-sum --lang python  # Create a starter solution
cojudge run two-sum solution.py    # Run sample tests
cojudge submit two-sum solution.py # Run submission tests
cojudge --help                     # See all commands
```

Docker must be running for `run` and `submit`. The CLI uses the name `cojudge`, even though the learning application is called DevPrep.

## Troubleshooting

- **Code will not run:** Make sure Docker is installed and running, and that the required language image has been downloaded. The first download needs internet access.
- **Docker socket cannot be found:** If you use OrbStack, try `export DOCKER_HOST="unix://$HOME/.orbstack/run/docker.sock"` before starting the app. For Colima, check `colima status` for the socket path and configure your Docker environment accordingly.
- **The address is already in use:** Stop the other server or choose another port; for example, `PORT=5376 ./run.sh`.
- **Progress looks different in another browser:** Browser-stored data is local to that browser. Export and import progress to move it, and back up the SQLite database separately.

## More documentation

- [Add or edit problems](docs/ADD_PROBLEMS.md)
- [Add a programming language](docs/ADD_LANGUAGE.md)
- [Desktop development and packaging](docs/DESKTOP.md)
- [SQLite backup and restore](docs/maintenance/sqlite-backup-restore.md)

Problems and courses are seeded into `~/cojudge` on first start; local content overrides the bundled copies. Set `COJUDGE_CONTENT_DIR` to use another content directory. See the problem authoring guide for details.
