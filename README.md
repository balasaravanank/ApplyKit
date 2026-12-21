# ApplyKit 3.1.0

[Multi-user deployment and operations](PRODUCTION.md) • [Windows and Linux setup](GUIDE.md)

The public extension works without an account. Deploy the optional gateway with Docker Compose or the Kubernetes Helm chart to serve the practice page, privacy notice and invited field matching. Only distribute the extension ZIP through Chrome. Keep operator secrets and backend files separate.

## Development on Linux
**Working from Windows over SSH?** Start with [the Windows and Linux guide](GUIDE.md).

This folder contains an editable Chrome extension and its development tests. Open this entire folder in your local editor or Codex. There is no compilation step to use the extension.

## Run the extension

1. Keep this folder in a permanent location. Open Chrome on the Linux machine that runs Ollama.
2. Visit `chrome://extensions`, enable Developer mode, click **Load unpacked**, and select the **ApplyKit** subfolder containing `manifest.json`.
3. Pin the extension and click **Set up my profile**. For model setup, see **Local AI → Linux setup**. Full instructions, including systemd configuration, are in [ApplyKit/README.txt](ApplyKit/README.txt).
4. Edit the JS, CSS or HTML directly under ApplyKit. Reload the extension on `chrome://extensions`, then reload the application page.

To preserve an existing unpacked profile, back up your extension files and update the contents of the existing extension folder in place. Moving or uninstalling the extension may make that profile unavailable.

## Development checks

Use Node.js 24, npm, Bash, zip and unzip. The bundled libraries are already present. Only testing needs npm dependencies.

```bash
npm ci
npx playwright-core install chromium --no-shell
npm test
npm run pack
```

Playwright uses a temporary, isolated Chromium profile. Test scripts create scratch/testbuild, grant permissions only to the test extension copy and use fictional applicant data. The model integration test uses a simulated Ollama server by default. The scripts write screenshots and test output in this project. Run them in a user-owned folder.

For a live smoke test, first run npm test. The AI test prints the test extension origin. Add that exact origin to OLLAMA_ORIGINS on your test server as explained in the extension README. Then run the following with an installed model.

```bash
LIVE_MODEL=qwen2.5:0.5b npm run test:live
```

The live smoke test uses a fictional résumé and an unfamiliar start-date question. Individual models may produce different answers. This does not measure real portal accuracy. The tests also check that a reverted value is not counted as a success, unexpected keys are ignored, suggestions require approval, and the offline path displays an error.

## Project map

- ApplyKit/local.js handles the loopback-only client, JSON schemas and validation.
- ApplyKit/settings.js handles model discovery, selection, and permissions.
- ApplyKit/parse.js and profile.js handle extraction and review.
- ApplyKit/fill.js reads fields and verifies writes. popup.js shows suggestions and calls the model only after a user request.
- check.sh and check-ai.sh run the browser tests. parser-tests.mjs covers parsing. Test documents are fictional. fixtures.py can regenerate them with Python, python-docx and reportlab.
- npm run pack produces dist/applykit-store.zip without tests, credentials, model weights or personal data.
