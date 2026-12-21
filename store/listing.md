# ApplyKit 3.1.0 listing draft

## Short description

Import your résumé and fill job applications with a saved local profile.

## Detailed description

ApplyKit helps you reuse your details on job applications. Import a text-based PDF, DOCX or TXT résumé, review the suggestions and save the fields you want to reuse. You can also enter your information manually.

Open ApplyKit on a job application to inspect the matches and uncheck anything you want to leave blank. Choose whether to attach your résumé. ApplyKit checks the result of ordinary field changes, flags detected fields it cannot confidently match and leaves submission to you. Always check the site's own upload and validation messages. Embedded forms, repeated employment records and custom controls may require manual work.

Your profile is stored locally in Chrome. Matching works without an account or an AI model. Optionally connect a trusted Ollama server over loopback and review the information before requesting additional suggestions. If you use a tunnel, the requests go to your server. No hosted AI service is required. Invited users can connect a trusted shared server for field matching. Review the field labels, types and candidate key names before sending them. Your résumé and saved answers are not sent to this shared service.

ApplyKit reads form labels and controls on the page you choose. Optional page-load autofill requires your permission for one HTTPS hostname and may cover multiple employers on that hostname. Sites can read filled information before submission.

## Dashboard fields and reviewer notes

Single purpose — reuse a candidate's saved profile to complete job application forms.

- activeTab grants temporary access when you open ApplyKit on an application.
- scripting reads form labels and writes selected values in accessible frames. It registers the autofill script only for explicitly enabled sites.
- storage saves the reviewed profile, résumé, custom answers and preferences on this device.
- Optional HTTPS host access lets the user select individual job hosts for future page loads. The manifest supports arbitrary HTTPS job portals. It also allows connecting to a user-selected HTTPS matching server. Runtime requests cover one selected hostname at a time.
- Optional HTTP loopback access lets users list downloaded Ollama models and request structured suggestions at 127.0.0.1 port 11434. Chrome host permissions do not restrict the port. An optional development gateway uses loopback port 8787.
- Remote code — no. Bundled JavaScript performs parsing and matching. The external model returns data. ApplyKit does not execute responses.

Review privacy answers against the actual version. Account for personal identifiers, locations, résumé and form content, salary and other application answers, third-party sites receiving filled values and optional model processing. Complete the dashboard's current data handling and limited-use questions accurately. Provide the public privacy URL and a monitored developer contact.

Test instructions — no credentials required. Open ApplyKit and set a fictional name, email and job title. Save the profile. On a test job form with standard visible labels inspect Matched, deselect one field and click Fill. The deselected field should stay blank. No submission is needed. Optional Ollama is off by default. No model is needed for the main feature. Supply a revocable test key and server address through the private reviewer instructions if demonstrating the shared feature.

Assets — use 01-review.png and 02-profile.png, both from the release build using fictional data. The 128 px extension icon is included in the upload ZIP. Check the contact details, privacy policy, version, and current dashboard before submitting.
