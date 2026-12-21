ApplyKit 3.1.0 • Chrome 132+ on desktop

INSTALL
Extract the ZIP and keep the folder somewhere permanent. In Chrome, open
chrome://extensions, enable Developer mode, click Load unpacked and select
the folder containing manifest.json. Open the puzzle-piece menu and pin ApplyKit.

UPDATING AN UNPACKED INSTALLATION
Keep the same folder path. Replace the files inside your existing ApplyKit
folder with these files, then click Reload on chrome://extensions. Do not
remove the old extension first, as Chrome may delete the profile.

SET UP
Click ApplyKit, then Set up my profile. Drop in a text-based PDF, DOCX or
TXT résumé (5 MB max). The importer uses English labels and common résumé
layouts. It reads up to 30 PDF pages or 80,000 characters, without OCR.
Review the suggestions beside the extracted text. Edit suggestions or uncheck
them before importing. Existing answers that differ start unchecked. Import
replaces the attached file. Keep file only skips the suggestions. Click Save
profile to store your changes.
Use Edit profile to make changes. Removing the file leaves profile answers intact.

APPLY
Open ApplyKit on the application. Inspect Matched and uncheck anything you
want to skip. Check manually lists fields that need your attention. Click
the circular arrow to refresh the scan after a page changes. Select Attach
résumé if you want to share it, then click Fill. Some sites immediately upload it. Check
the displayed attachment and review all answers, especially eligibility,
sponsorship and dates. Repeat on later steps. ApplyKit never submits the form.
Custom questions match the wording of a visible label or placeholder.
The extension supports common English fields and native dropdowns. Complex
widgets, embedded forms on other domains, repeated jobs or schools, and
unusual questions may need manual input. Open embedded forms in their own tab.

AUTOMATIC FILL
On trusted HTTPS sites, optionally enable Autofill on page load and grant
Chrome's site permission. Matching pages on the entire hostname, including
other employers using that host, can read filled data before you submit.
It looks for several application fields on page load and briefly watches
for delayed forms. Automatic fill skips files, expected salary, relocation,
eligibility, sponsorship, custom answers and cover letters. Use the popup
to include those items.
Turn the switch off on the same hostname to disable.

PRIVACY
ApplyKit parses locally and stores your résumé and answers in the current
browser profile. Browser sync is not used. Shared matching is a separate opt-in service.
Storage is not separately encrypted. Use a private browser profile on a
trusted device. The activeTab and scripting permissions let ApplyKit fill
the page you invoke it on. Optional automatic fill needs ongoing access to sites you choose.
Ollama uses separate optional permission for HTTP on 127.0.0.1. Delete saved data in the editor clears local data and automatic
settings. This does not remove information already shared with a website.

OPTIONAL SHARED FIELD MATCHING
Everyone can use ordinary autofill without a login or an AI server. If
invited, open Edit profile → AI settings → Shared field matching. Verify
your operator and their privacy policy before entering an HTTPS server
address and individual key. Connecting sends the key to that origin.
Access is for this browser session. Disconnect to remove the session key.
While connected, shared matching takes priority over local field matching.
Review the exact question metadata before sending. Labels may contain
personal information. The request includes up to 12 labels, their types,
IDs and allowed field names. Saved answers and résumé files are excluded.
Suggestions require selection. No shared AI request runs on page load.
Résumé suggestions use only the separate local Ollama setting.

OPTIONAL LOCAL AI ON LINUX
Run Chrome and Ollama together or forward loopback with SSH to your own trusted workstation. Download Ollama from ollama.com.
Use a local model with JSON schema support. Choose a model that fits your RAM.
If you already use a systemd service, follow the service instructions below.

1. Open ApplyKit → Edit profile (or Set up my profile) → AI settings → Local AI → Linux setup.
2. Run the displayed command in a terminal. It uses your actual extension ID.
   Keep that terminal open. Never expose port 11434 to the internet.
3. In another terminal run ollama pull qwen2.5:7b, or use an existing model.
   The download needs internet. The local model can run offline afterward.
4. Click Connect Ollama. Approve loopback access and select the model.
5. On résumé import, expand Check with local AI. Edit the excerpt as needed
   before analyzing. Only suggestions found in that excerpt are shown.
   Inspect the meaning yourself. A quote may refer to the wrong employer.
6. In the popup, expand Review with local AI if a question is eligible.
   Check the payload and click Match these fields. Keep the popup open.
   Tick the suggestions you want to fill. Verify all answers on the website.
7. Choose Disconnect in Local AI to disable it and revoke loopback access.

If Ollama runs under systemd, do not start a second server. Check your
existing service settings first. Use sudo systemctl edit ollama to add the
following settings, replacing EXTENSION_ID with the ID shown on
chrome://extensions. Preserve other allowed origins you already need.

[Service]
Environment="OLLAMA_ORIGINS=chrome-extension://EXTENSION_ID"
Environment="OLLAMA_NO_CLOUD=1"

Then run sudo systemctl daemon-reload and sudo systemctl restart ollama
when no other workload is using it. Changing the folder path may change
the extension ID, requiring another update to the allowed origin.
A 403 usually means the extension origin is missing from OLLAMA_ORIGINS.

Local AI is optional. It contacts only http://127.0.0.1:11434 through
/api/tags and /api/chat. Use a trusted Ollama installation. The model and
server are separate programs and have their own privacy settings. A port
forward or proxy could send data elsewhere. ApplyKit filters known remote
models and rejects HTTP redirects. Use OLLAMA_NO_CLOUD=1 on the server.
Form matching sends up to 12 eligible labels, control types and allowed
profile key names. Labels may themselves contain personal text. Saved
answers and attachments are excluded. Résumé analysis sends only the
reviewed text excerpt (up to 10,000 characters) with the extraction prompt
and schema. Nothing goes to the model on automatic page loads.
The basic parser and form filler work even if Ollama is unavailable.
On Windows with a Linux server, forward the Ollama port with SSH. On Windows
run ssh -N -L 127.0.0.1:11434:127.0.0.1:11434 USER@SERVER and use the
Linux setup above on the server. Reviewed model inputs then travel to the
server through SSH. Only use a trusted server. Keep both ends on loopback.

Third-party libraries bundled locally in vendor
PDF.js (pdfjs-dist 5.4.624, Apache-2.0) and fflate (0.8.4, MIT).
Inter variable font (SIL Open Font License). See the bundled license files.
