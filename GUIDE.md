# ApplyKit on Windows with a Linux server

For hosting and multi-user access, read PRODUCTION.md in the source archive. These steps cover development, testing and publishing the browser extension.

Keep the source, Git checkout, browser tests and optional Ollama on Linux. Run Chrome on Windows. Each time you change code, copy the built ZIP back to Windows and reload the same unpacked folder. Chrome does not see files inside an ordinary SSH terminal.

These steps assume PowerShell, Chrome 132 or later, an existing SSH account and Debian or Ubuntu Linux. Substitute your own login and server. Blocks marked Windows run on your PC. Blocks marked Linux run after SSH. GitHub is the example Git host.

## 1. Copy the project once

**Windows · PowerShell** — Save `applykit-platform.zip` to Downloads. The archive contains the files at its root. Keep your earlier installation if you want to preserve its saved profile.

```powershell
$Server = 'YOUR_USER@YOUR_SERVER'
Set-Location "$HOME\Downloads"
Get-Command ssh, scp
ssh $Server 'hostname; whoami'
scp .\applykit-platform.zip "${Server}:applykit-platform.zip"
ssh $Server
```

Verify the SSH host fingerprint with your server administrator on first connection. Install Windows OpenSSH Client under Optional Features if the commands are missing. For a different SSH port, use `ssh -p 2222` and `scp -P 2222` or set up a host alias in `$HOME\.ssh\config` and use the alias as `$Server`. Define `$Server` again in each new PowerShell window.

**Linux · SSH** — Check that your intended directory is free. If you already have a checkout at ~/applykit, use that checkout and review changes in a separate folder. Do not unzip over work in progress.

```bash
sudo apt-get update
sudo apt-get install -y git unzip zip
mkdir "$HOME/applykit" && unzip -q "$HOME/applykit-platform.zip" -d "$HOME/applykit"
cd "$HOME/applykit"
ls ApplyKit/manifest.json package.json
node --version
npm --version
```

Use Node.js 24 LTS. If missing, use the [official Node installation instructions](https://nodejs.org/en/download). If nvm is already installed, run `nvm install 24` and `nvm use 24`. Run npm as your normal Linux user. You only need administrator privileges for system packages.

## 2. Test and build

**Linux · SSH**

```bash
cd ~/applykit
npm ci
npx playwright-core install chromium --no-shell
npm run release
```

If Playwright reports missing Linux libraries, install its Chromium dependencies with `npx playwright-core install-deps chromium` on a supported host and retry. This may require sudo. Tests use a temporary Chromium profile and fictional data. No display, Google login or LLM is needed.

A successful run ends with “Release ZIP loaded in Chromium. Profile import and seven practice answers verified.” It creates:

- `dist/applykit-store.zip` — the extension only, with manifest.json at its root.
- `store/01-review.png` and `store/02-profile.png` — current listing screenshots from the release build.

If the tests fail, stop and inspect the first failed assertion. An older ZIP may still exist. For a quick local iteration, use `npm run pack` after editing. It skips the browser tests. Always use `npm run release` before publishing.

## 3. Load the build into Windows Chrome

**Windows · second PowerShell window** — Keep the SSH window available for Linux commands. Download the helper and a fictional résumé from your own server. Inspect the helper before running it.

```powershell
$Server = 'YOUR_USER@YOUR_SERVER'
Set-Location "$HOME\Downloads"
scp "${Server}:applykit/tools/sync.ps1" .
scp "${Server}:applykit/sample.pdf" .
Get-Content .\sync.ps1
.\sync.ps1 -Server $Server
```

For a custom port add `-Port 2222` to the helper call. It copies the build only. It keeps one previous build inside its managed folder. Never edit source files there.

**Manual alternative** — If scripts are blocked, leave the execution policy alone. Use this instead. If switching from a previous version, make sure old files are not left in the extension folder.

```powershell
$D = Join-Path $HOME 'ApplyKit-Dev'
New-Item -ItemType Directory -Path $D -Force
scp "${Server}:applykit/dist/applykit-store.zip" "$D\applykit-store.zip"
if ($LASTEXITCODE -ne 0) { throw 'Download failed' }
Expand-Archive -LiteralPath "$D\applykit-store.zip" -DestinationPath "$D\extension" -Force
```

**Windows · Chrome**

1. Visit `chrome://extensions` and enable Developer mode.
2. Click **Load unpacked**. Select `%USERPROFILE%\ApplyKit-Dev\extension`. This folder must directly contain manifest.json.
3. Pin ApplyKit. Click **Set up my profile**, choose sample.pdf, review the fictional values and click **Import**, then **Save profile**. Use a separate Chrome profile to avoid mixing test and real answers.
4. For later builds, use the circular **Reload** button on the same extension and refresh the form tab. Removing the extension may delete local profile data. The Web Store install is a separate extension identity and does not automatically inherit unpacked data.

## 4. Try the practice form without an external job site

**Linux · SSH**

```bash
cd ~/applykit
npm run demo
```

**Windows · PowerShell** — Open a separate SSH tunnel. Keep it running.

```powershell
$Server = 'YOUR_USER@YOUR_SERVER'
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:4317:127.0.0.1:4317 $Server
```

Open **http://127.0.0.1:4317/** in Windows Chrome. Click ApplyKit on that tab and inspect the matches. This page is served only on loopback, has no submission endpoint and requires no public port. Use fictional data.

| Check | Expected result |
|---|---|
| Default sample, unchanged, AI off | Seven fields filled, including California |
| Existing city | “Keep this value” stays unchanged |
| Reference email, motivation and date | Stay empty |
| Reset, uncheck Last name and fill | Six fields filled, last name empty |
| Reset and select Attach résumé | File control shows sample.pdf |
| Disable or disconnect Ollama | Basic matching still works |

The optional automatic mode is only visible on HTTPS. Use the regular popup on this HTTP practice page. Stop both the demo and tunnel with Ctrl+C when finished. If port 4317 is busy on Windows, use 4318 as the first port and visit http://127.0.0.1:4318/. If the tunnel reports forwarding is prohibited, ask your server administrator or run the practice server locally.

## 5. Edit, test, fix and push from Linux

In VS Code on Windows, install Remote – SSH, connect to the same server and open `~/applykit`. You can also edit inside your SSH session. Work only in the server checkout. The Git remote is independent of the Windows SSH connection.

For a new project, create an empty GitHub repository, preferably private. Do not initialize it with a README. Configure Git access from Linux using your Git provider's normal sign-in. For GitHub with the GitHub CLI installed, run `gh auth login`, choose HTTPS and browser sign-in, then `gh auth setup-git`. Open the device link on Windows if prompted. Alternatively, use a Linux SSH key registered to your Git account and the repository's SSH URL. Never copy your Windows private key into the repository.

**Linux · first push only** — Use this block only for a new checkout and empty remote. If Git asks for identity, set your name and email with `git config user.name` and `git config user.email` in this checkout.

```bash
cd ~/applykit
git init -b main
git add .github .gitignore .dockerignore .env.example Dockerfile compose*.yaml ApplyKit api deploy tools store GUIDE.md GUIDE.html PRODUCTION.md README.md package*.json package.sh check*.sh *.mjs fixtures.py sample.pdf sample.txt sample.docx
git status --short
git diff --cached --stat
```

Confirm only code, listing assets and fictional samples are staged. Keep real résumés, browser data, tokens and private keys out of Git. Then run:

```bash
git commit -m "Add ApplyKit extension, tests and release tools"
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPO.git
git push -u origin main
```

If the remote already contains work, clone it separately and integrate changes on a branch. Do not force-push over an existing branch.

**Linux · normal bug-fix cycle**

```bash
cd ~/applykit
git switch main
git pull --ff-only
git switch -c fix/field-matching
```

1. Reproduce the bug with fictional HTML in test.mjs or a résumé string in parser-tests.mjs. Record what the field should contain or why it must stay empty.
2. Run `npm test` to confirm the failure. Edit the corresponding code, then run `npm run release`.
3. On Windows run `.\sync.ps1 -Server $Server` from Downloads, reload the extension, refresh the tab and repeat the manual test.
4. Inspect the changes and push the branch. Replace the sample file paths below with the files you changed.

```bash
git diff
git add ApplyKit/fill.js test.mjs
git diff --cached
git commit -m "Fix field matching and add regression coverage"
git push -u origin HEAD
```

Open a pull request and merge after review. Publishing to Git does not update the installed Chrome extension or submit to Google.

| Symptom | Where to look |
|---|---|
| Wrong résumé extraction | ApplyKit/parse.js and parser-tests.mjs |
| Missed or incorrect form field | ApplyKit/fill.js and test.mjs |
| Popup or profile error | Right-click the popup and choose Inspect, or open the profile tab and press F12 |
| Error during page autofill | chrome://extensions → ApplyKit → Errors and the form tab’s DevTools console |
| Outdated code | Verify the server build succeeded, download again, reload Chrome extension and refresh the site |
| Model issue | ApplyKit/local.js, settings.js and ai-test.mjs |

## 6. Optional Ollama on Linux

Skip this section for the normal extension. Keep the server bound to 127.0.0.1. Use only a server you trust. An SSH tunnel carries reviewed résumé text or question labels to Linux, where model processing happens. No public Ollama port is needed.

1. Install Ollama on Linux. In the Windows extension open **Edit profile → Local AI → Linux setup**. Copy the displayed command with the actual Windows extension ID and run it on Linux. If Ollama is already a systemd service, use the override instructions in ApplyKit/README.txt instead. A restart can interrupt other users.
2. In a second Linux shell run `ollama pull qwen2.5:7b` or select another local model that fits the workstation. Check `curl http://127.0.0.1:11434/api/tags`.
3. Open a separate Windows PowerShell tunnel. If Windows already has Ollama listening on port 11434, use that local instance or stop it before forwarding. Do not expose Ollama on 0.0.0.0.

```powershell
$Server = 'YOUR_USER@YOUR_SERVER'
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:11434:127.0.0.1:11434 $Server
```

4. On Windows click **Connect Ollama**, approve loopback access and choose the downloaded model. Review the text or field metadata before sending it. Suggested field mappings start unchecked.
5. For a 403, verify the allowed extension origin on Linux. If the extension ID changes after installation from the store, update OLLAMA_ORIGINS. Disconnect the model in ApplyKit and close the tunnel when finished.

## 7. Publish to the Chrome Web Store

1. Use a reviewed Git commit. For updates, increase the version in ApplyKit/manifest.json and run `npm version 3.1.1 --no-git-tag-version` using your actual next version. The two versions must match. Run `npm run release` again, then sync and manually test that exact build.
2. Review store/privacy.html and store/listing.md. Set your actual monitored publisher contact in the dashboard. Publish a reviewed copy of privacy.html on a public HTTPS page you control, such as a dedicated GitHub Pages site. Only publish the policy file. Verify that a signed-out user can read it without logging in. The dashboard needs the live URL.
3. Copy the latest listing assets to Windows from the release checkout.

```powershell
$Server = 'YOUR_USER@YOUR_SERVER'
scp -r "${Server}:applykit/store" "$HOME\Downloads"
```

4. Enable two-step verification for your Google account. [Register as a developer](https://developer.chrome.com/docs/webstore/register), pay the one-time fee shown by Google and complete contact and publisher verification.
5. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), select **Add new item** and upload **%USERPROFILE%\ApplyKit-Dev\applykit-store.zip**. This file has manifest.json at its root. Never upload the development source archive. For updates use the existing item's Package tab.
6. Complete Store listing, Privacy practices, Distribution and Test instructions. The project includes two 1280×800 screenshots and a 128×128 icon. Use the listing draft as a starting point. Disclose local storage, website access, optional auto-fill and optional Ollama accurately. Do not claim testing on specific portals without evidence.
7. Choose the intended visibility. Private limits access to specified testers. Unlisted means anyone with the link may access it. Choose Public when ready for broad distribution. Submit for review and choose deferred publication if you want control over the launch date. Review approval is up to Google.

Official references — [ZIP preparation](https://developer.chrome.com/docs/webstore/prepare), [listing images](https://developer.chrome.com/docs/webstore/images), [privacy disclosures](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), [submission](https://developer.chrome.com/docs/webstore/publish).
