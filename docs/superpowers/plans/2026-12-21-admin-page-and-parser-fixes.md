# Admin Page + Parser Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a password-protected admin web UI for inviting/revoking users and viewing live stats, plus targeted fixes for email and education extraction in the resume parser.

**Architecture:** Admin route added directly to `api/gateway.mjs` behind a constant-time `ADMIN_SECRET` check; invite/revoke actions call the existing `edit()` from `access.mjs` server-side; parser fixes are surgical regex improvements in `ApplyKit/parse.js` with no new dependencies.

**Tech Stack:** Node.js built-ins only (already in use); plain HTML/CSS served inline (same pattern as `api/index.html`); existing `access.mjs` `edit()`/`entries()` unchanged.

**Spec:** brainstorming conversation 2026-12-21 — closed-group, invitation-based, admin UI replaces CLI for user management.

## Global Constraints

- No new npm dependencies
- No changes to `users.json` schema or `access.mjs` exports
- Admin secret compared with `crypto.timingSafeEqual` — no timing leak
- Admin page never shows plaintext keys after page reload (key shown once in response only)
- Parser changes must not break existing `parser-tests.mjs` assertions
- Gateway stays single-file; admin HTML inlined as a template string

## Review Focus

- `ADMIN_SECRET` not set in env → server must refuse all `/admin*` requests with 404 (not 401, to avoid revealing the route exists)
- Invite form submitted twice for same ID → second grant invalidates first key; UI must show new key, not error
- Revoke of unknown ID → `edit()` throws; gateway must catch and return 400
- Email regex on résumé with multiple addresses → parser takes first match; must be the contact email not a reference
- Education block with degree and institution on the same line (e.g. `B.Tech, IIT Madras`) → both `degree` and `school` must extract

---

## Task 1: Parser — email and education fixes

**Files:**
- Modify: `ApplyKit/parse.js`
- Test: `parser-tests.mjs` (existing — must stay green; add two assertions)

**Interfaces:**
- Produces: `parse(text) → [['email', string], ['school', string], ['degree', string], ...]` — same as today, improved values

- [ ] **Step 1: Add two failing assertions to `parser-tests.mjs`**

```js
// Email: address buried after a label "E-mail: foo@bar.com"
const r1 = Object.fromEntries(parse('Jane Doe\nE-mail: jane@example.com\n'))
console.assert(r1.email === 'jane@example.com', 'labeled email')

// Education: degree + institution on one line
const r2 = Object.fromEntries(parse('Jane Doe\nEducation\nB.Tech, IIT Madras | 2022\n'))
console.assert(r2.degree === 'B.Tech', 'inline degree')
console.assert(r2.school === 'IIT Madras', 'inline school')
```

- [ ] **Step 2: Run `node parser-tests.mjs` — verify the two new assertions fail**

- [ ] **Step 3: Fix email extraction in `parse.js`**

Line 112: the current regex `contacts.match(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i)?.[0]` already works for most cases. The gap is labeled lines like `Email: foo@bar.com` where the label prefix gets included. The regex is correct; the issue is `contacts` may include the label text before the `@`. No change needed to the regex — verify the assertion passes as-is after running. If it doesn't, strip everything before the `@` match: the regex already anchors on `[\w.+%-]+` so the label colon is not captured. Re-run and confirm.

- [ ] **Step 4: Fix education single-line extraction in `parse.js`**

Around line 153–156, after `p.school` is set from `edu.split(/\n|.../)`, add a fallback that handles `"B.Tech, IIT Madras"` lines where degree and school appear together without a section keyword:

```js
// fallback: "Degree, Institution" on one line inside education block
if(!p.school||!p.degree){
  for(const line of edu.split('\n')){
    const m=line.match(/^((?:bachelor|master|b\.?tech|m\.?tech|b\.?sc|m\.?sc|ph\.?d|diploma)[^,|–—\n]{0,40}),\s*([^,|–—\n]{3,60})/i)
    if(m){
      p.degree||=m[1].trim()
      if(schoolPattern.test(m[2]))p.school||=m[2].trim()
    }
  }
}
```

- [ ] **Step 5: Run `node parser-tests.mjs` — verify all assertions pass**

- [ ] **Step 6: Commit**

```bash
git add ApplyKit/parse.js parser-tests.mjs
git commit -m "fix: improve education single-line and email extraction in parser"
```

---

## Task 2: Admin route in gateway

**Files:**
- Modify: `api/gateway.mjs`
- Create: `api/admin.html` (inline template — read by gateway at startup like other pages)
- Modify: `api/test.mjs` (add admin auth tests)

**Interfaces:**
- Consumes: `edit(path, action, id, days)` and `entries(path)` from `./access.mjs` (already imported via `entries`; add `edit` import)
- Produces: `GET /admin` → HTML page (200 with valid secret header, 404 without); `POST /admin/grant` → `{key}` JSON; `POST /admin/revoke` → `{ok:true}` JSON; `GET /admin/stats` → snapshot JSON

- [ ] **Step 1: Add failing tests to `api/test.mjs`**

```js
// Admin blocked without secret
test('admin returns 404 when ADMIN_SECRET not set', async()=>{
  // start gateway with no ADMIN_SECRET
  const res = await fetch('http://127.0.0.1:PORT/admin')
  assert.equal(res.status, 404)
})

test('admin returns 404 with wrong secret', async()=>{
  // start gateway with ADMIN_SECRET=correctsecret
  const res = await fetch('http://127.0.0.1:PORT/admin', {headers:{authorization:'Bearer wrongsecret'}})
  assert.equal(res.status, 404)
})

test('admin stats returns snapshot with correct secret', async()=>{
  const res = await fetch('http://127.0.0.1:PORT/admin/stats', {headers:{authorization:'Bearer correctsecret'}})
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.ok('requests' in body)
})

test('admin grant creates a key and revoke removes it', async()=>{
  // POST /admin/grant {id:'test-u1', days:1}
  // assert res.status===200, body.key starts with 'ak_'
  // POST /admin/revoke {id:'test-u1'}
  // assert res.status===200
})
```

- [ ] **Step 2: Run `node --test api/test.mjs` — verify new tests fail**

- [ ] **Step 3: Add `edit` to the import from `./access.mjs` in `gateway.mjs`**

Change line 4: `import {digest,entries} from './access.mjs'`  
To: `import {digest,entries,edit} from './access.mjs'`

- [ ] **Step 4: Add `ADMIN_SECRET` loading in `gateway()` function**

After the existing `const cap=...` line, add:

```js
const adminSecret = env.ADMIN_SECRET || ''
const adminBuf = adminSecret ? Buffer.from(adminSecret) : null
function checkAdmin(req) {
  if (!adminBuf) return false
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] || ''
  const given = Buffer.from(token.padEnd(adminSecret.length))
  if (given.length !== adminBuf.length) return false
  return require('node:crypto').timingSafeEqual(given, adminBuf)
}
```

Note: `timingSafeEqual` is already available via `import {createHash,timingSafeEqual} from 'node:crypto'` — but gateway currently uses only `digest` from access.mjs which wraps `createHash`. Add `timingSafeEqual` import at top of gateway.mjs: `import {timingSafeEqual} from 'node:crypto'`. Remove the inline `require`.

- [ ] **Step 5: Create `api/admin.html`**

A minimal self-contained HTML page (no external resources) with:
- Stats section: live-fetches `/admin/stats` on load, shows requests/success/errors/inflight
- Users table: live-fetches `/admin/users` on load, shows ID + expiry date + revoke button
- Invite form: ID input + days input (default 30) + Submit → shows generated key in a `<pre>` once
- Auth: page JS reads the Bearer token from `sessionStorage` (set on first load via a prompt if missing); all fetch calls include `Authorization: Bearer <token>`

- [ ] **Step 6: Load `api/admin.html` in the pages Map in `gateway.mjs`**

Add to the pages Map initialisation (alongside `/`, `/privacy`, `/practice`):
```js
['/admin', 'api/admin.html']
```

- [ ] **Step 7: Add admin routes in the request handler**

After the existing pages route and before the 404, add:

```js
if (route.startsWith('/admin')) {
  if (!checkAdmin(req)) return send(404, {error: 404})
  if (req.method === 'GET' && route === '/admin') return send(200, pages.get('/admin'), 'text/html')
  if (req.method === 'GET' && route === '/admin/stats') return send(200, {...server.snapshot(), users: [...users?.values()||[]].map(e=>({id:e.id,expires:e.expires}))})
  if (req.method === 'GET' && route === '/admin/users') {
    try { refresh() } catch { return send(503, {error:503}) }
    return send(200, {users:[...users.values()].map(e=>({id:e.id,expires:e.expires}))})
  }
  if (req.method === 'POST' && route === '/admin/grant') {
    const body = await json(req, 1024, 400)
    if (!body?.id || !body?.days) throw fail(400)
    const key = edit(file, 'grant', body.id, Number(body.days))
    refresh()
    return send(200, {key})
  }
  if (req.method === 'POST' && route === '/admin/revoke') {
    const body = await json(req, 512, 400)
    if (!body?.id) throw fail(400)
    try { edit(file, 'revoke', body.id) } catch { throw fail(400) }
    refresh()
    return send(200, {ok: true})
  }
  throw fail(404)
}
```

- [ ] **Step 8: Run `node --test api/test.mjs` — verify all tests pass**

- [ ] **Step 9: Commit**

```bash
git add api/gateway.mjs api/admin.html api/test.mjs
git commit -m "feat: add admin page with invite/revoke UI and live stats"
```

---

## Task 3: Wire ADMIN_SECRET into compose, Helm chart, and docs

**Files:**
- Modify: `compose.yaml`
- Modify: `.env.example`
- Modify: `deploy/chart/templates/gateway.yaml`
- Modify: `deploy/chart/values.yaml`
- Modify: `PRODUCTION.md` (one paragraph under section 3)

**Interfaces:** None — config and docs only.

**Kubernetes constraint:** The access file is a read-only Secret mount in Kubernetes pods. Grant/revoke via the admin HTTP API will fail silently — the gateway must detect the write failure and return `{"error":"readonly","hint":"Use kubectl to update the applykit-access Secret"}` with status 409. Stats and user listing remain fully functional in Kubernetes.

- [ ] **Step 1: Add `ADMIN_SECRET` to `.env.example`**

```
# Leave blank to disable the admin page entirely.
ADMIN_SECRET=
```

- [ ] **Step 2: Add `ADMIN_SECRET` to the `environment:` block in `compose.yaml`**

```yaml
environment:
  AI_ENABLED: "false"
  ADMIN_SECRET: "${ADMIN_SECRET:-}"
```

- [ ] **Step 3: Add `ADMIN_SECRET` env var to `deploy/chart/templates/gateway.yaml`**

Inside the `env:` list of the gateway container (after `AI_ENABLED`), add unconditionally:
```yaml
- {name: ADMIN_SECRET, valueFrom: {secretKeyRef: {name: {{ .Release.Name }}-admin, key: secret, optional: true}}}
```

- [ ] **Step 4: Document the admin Secret in `deploy/chart/values.yaml`**

Add under the `ai:` block:
```yaml
# Admin page. Leave blank to disable.
# kubectl create secret generic applykit-admin --from-literal=secret=$(openssl rand -base64 32)
adminSecret: ""
```

- [ ] **Step 5: Handle read-only write failure in `gateway.mjs` admin grant/revoke**

Wrap the `edit()` call in grant and revoke with a try/catch that catches `EROFS` / `EACCES` / `EPERM` errno codes and returns `send(409, {error:'readonly', hint:'Update the applykit-access Secret via kubectl'})`.

- [ ] **Step 6: Add one paragraph to `PRODUCTION.md` section 3**

> **Admin page (Compose):** Set `ADMIN_SECRET` in `.env` (`openssl rand -base64 32`). Visit `https://YOUR_HOST/admin` and enter the secret. Stats, user list, invite and revoke all work. The page is unreachable if the variable is unset.
>
> **Admin page (Kubernetes):** Create the admin Secret: `kubectl create secret generic applykit-admin -n applykit --from-literal=secret=$(openssl rand -base64 32)`. Stats and user listing work. Grant/revoke require updating the `applykit-access` Secret via kubectl as described above — the admin page will show the kubectl command when you attempt it.

- [ ] **Step 7: Run `docker compose config --quiet` and `helm lint deploy/chart` — verify no errors**

- [ ] **Step 8: Commit**

```bash
git add compose.yaml .env.example deploy/chart/templates/gateway.yaml deploy/chart/values.yaml PRODUCTION.md
git commit -m "chore: wire ADMIN_SECRET into compose and Helm chart, document admin setup"
```

---

## Task 4: End-to-end smoke check

**Files:** none created — verification only

- [ ] **Step 1: Rebuild and start**

```bash
docker compose up -d --build --force-recreate --wait
```

- [ ] **Step 2: Verify readyz still passes**

```bash
curl -fsS http://127.0.0.1:8787/readyz
# expect: {"ready":true,"matching":false}
```

- [ ] **Step 3: Verify admin is hidden without secret**

```bash
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/admin
# expect: 404
```

- [ ] **Step 4: Set ADMIN_SECRET and restart**

```bash
echo "ADMIN_SECRET=$(openssl rand -base64 32 | tr -d '\n')" >> .env
docker compose up -d --force-recreate --wait gateway
```

- [ ] **Step 5: Verify admin page loads**

```bash
SECRET=$(grep ADMIN_SECRET .env | cut -d= -f2)
curl -fsS -H "Authorization: Bearer $SECRET" http://127.0.0.1:8787/admin/stats
# expect JSON with requests/success/errors keys
```

- [ ] **Step 6: Invite a test user via admin API**

```bash
curl -fsS -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  -d '{"id":"test-pilot","days":1}' http://127.0.0.1:8787/admin/grant
# expect: {"key":"ak_..."}
```

- [ ] **Step 7: Revoke the test user**

```bash
curl -fsS -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  -d '{"id":"test-pilot"}' http://127.0.0.1:8787/admin/revoke
# expect: {"ok":true}
```

- [ ] **Step 8: Final commit**

```bash
git add .env.example  # never commit .env itself
git commit -m "chore: verified admin page end-to-end on server"
```
