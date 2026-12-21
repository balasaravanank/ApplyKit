# ApplyKit 3.1.0 · Multi-user operations

## 1. Choose what to deploy

Publish the same Chrome extension for all users. Each person keeps a separate profile in their own Chrome profile. Anyone can import a résumé and use ordinary matching without an account, subscription, network AI call or GPU. The extension can also use a personal Ollama instance.

For your first Linux server, start with Docker Compose. Use the Helm deployment when you have a managed cluster and an operator to run it. They are alternatives. Chrome runs on each user's device. Containers run the shared infrastructure.

| Component | What it handles | Persistence |
|---|---|---|
| Windows or Linux Chrome | Résumé parsing, profile, saved answers, form preview, filling and verification | Browser-local storage. Separate users must use separate Chrome profiles. |
| HTTPS gateway | Practice page, privacy page and optional authenticated field matching | No profile database. Per-user access list on a read-only mount. Aggregate counters in process. |
| Private Ollama | Matches field labels to allowed keys | Downloaded model cache. No public model port. |
| Chrome Web Store | Versioned extension distribution | Separate release and review process |

The shared feature is invitation-based. Operators issue an individual key per person. There is no self-service signup, billing, profile sync or cross-device history. A browser session key is a bearer credential. People who copy it can act as that user until it expires or is revoked. Use a dedicated, trusted domain and confidential key delivery.

### Data flow

1. After a user connects, Chrome sends an access key to the selected HTTPS origin. The gateway verifies its digest and expiration. The key stays in trusted extension session storage. A new browser session or extension reload requires reconnection.
2. For unfamiliar fields, the popup previews the exact question metadata. A click sends up to 12 labels, types, temporary IDs and names of suitable saved profile fields. Labels can include personal information. The set of available fields reveals which categories the user saved.
3. The server builds a fixed classification prompt. It rejects extra properties and oversized requests. The model does not see the access key, saved answer values or a résumé attachment. The shared API has no résumé upload, model management or general chat route.
4. Both sides check field keys against the allowed options. The user must tick each AI suggestion. Automatic page-load fill never calls the model. Chrome looks up the actual answer locally and passes it to the application website. Websites can read answers before submission. ApplyKit never submits applications.

Use fictional people for testing. Where an operator enables access logs or hosted monitoring, ensure headers, request bodies, URLs with queries and user data are not recorded. Review the privacy policy with your own operator contact, legal basis, service providers, retention periods and deletion process before onboarding users.

## 2. First launch on a Linux host

Use a supported Linux system with Docker Engine, Compose v2.24 or newer, Git, curl and Node.js 24. The Node gateway uses built-in modules. The Chrome project also uses npm dependencies for development tests. The Windows upload and Git steps are in GUIDE.md. All Linux commands below assume the project root at ~/applykit.

```bash
cd ~/applykit
docker version
docker compose version
docker compose config --quiet
docker compose up -d --build --wait
curl -fsS http://127.0.0.1:8787/readyz
docker compose ps
```

The basic service returns ready true and matching false. Visit /, /privacy or /practice. The API listens on the server's loopback interface only. From Windows PowerShell, use a tunnel for staging.

```powershell
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8787:127.0.0.1:8787 YOUR_USER@YOUR_SERVER
```

Open http://127.0.0.1:8787/practice in Windows Chrome. Only this exact HTTP loopback origin is permitted for development shared matching. End users use your public HTTPS address and do not need SSH.

## 3. Optional shared AI and invitations

Choose a machine that can fit the model and its context. Defaults are a CPU Ollama service, 4 CPUs and a 12 GiB model-container limit. These are starting settings, not measured capacity. Allow additional RAM for the host and several GB of disk for weights. To trial a smaller model set MODEL=qwen2.5:0.5b in .env. Quality varies. Use downloaded models licensed for your use. Do not give applicants server shell access.

```bash
cd ~/applykit
# For a new installation only. Keep your existing .env during upgrades.
test -f .env || cp .env.example .env
node api/access.mjs grant pilot-001 30
stack=(docker compose -f compose.yaml -f compose.ai.yaml)
"${stack[@]}" up -d --build --wait
"${stack[@]}" exec -T ollama sh -c 'ollama pull "${MODEL_NAME:-qwen2.5:7b}"'
"${stack[@]}" exec -T ollama ollama list
curl -fsS http://127.0.0.1:8787/readyz
```

The grant command prints a secret once. Share it privately with one person. The number is its lifetime in days, 1 to 365. Keep the operator ID pseudonymous. The model must be present before the first request. A healthy gateway does not imply model availability. If you change MODEL, pull the new model and recreate the services. Model selection belongs to the operator, not the client.

The user opens **Edit profile → AI settings → Shared field matching**, enters the trusted address and key and connects. Save an available start date in the profile. On the practice page, inspect the unfamiliar start-date question under **Review with shared AI**, check the payload, click **Match these fields** and review any suggested mapping. If the model returns unknown, complete it manually.

### Rotate and revoke

```bash
# Reissuing for the same ID invalidates the previous key.
node api/access.mjs grant pilot-001 30
node api/access.mjs revoke pilot-001
```

The file .private/access/users.json contains hashes, user IDs and expiry times. It contains no plaintext keys. Treat it as sensitive. Use a single administrator process for edits, protect and back it up separately, and never commit it. The gateway reads the directory read-only and reloads replacements on subsequent calls. Existing in-flight requests may finish. Revocation is immediate on the next request in Compose. If hosting many tenants or requiring SSO, implement a managed identity provider and shared quotas before broader enrollment.

## 4. Publish the service over HTTPS

Use a dedicated domain you control. Set the DNS A record and any AAAA record to the correct host. Allow inbound TCP 80 and 443 for Caddy. Keep port 8787 on localhost, never expose port 11434, and restrict administrative SSH. If an ingress or proxy already owns ports 80 and 443, use it instead of the Caddy overlay. Forward to the local gateway, restrict request size, allow up to 115 seconds upstream, and redact authorization headers.

Set PUBLIC_HOST in .env to a real hostname without a scheme or path. Review store/privacy.html first. From the Linux checkout run the following for the service with shared matching. For the public site without AI omit the compose.ai.yaml argument.

```bash
stack=(docker compose -f compose.yaml -f compose.ai.yaml -f compose.https.yaml)
"${stack[@]}" config --quiet
"${stack[@]}" up -d --build --wait
"${stack[@]}" ps
curl -fsS https://YOUR_HOST/readyz
curl -fsS https://YOUR_HOST/privacy
```

Caddy obtains certificates once DNS and network access are ready. Application users enter https://YOUR_HOST in the extension. The service is independent of your SSH session. Keep the same Compose file list for updates. If removing a previously enabled service, explicitly stop that service in the old stack first. Keep the certificates and model volumes. Do not use down -v on a real stack.

## 5. Kubernetes rollout with Helm

Use a dedicated namespace with a working storage class, an ingress controller supporting HTTPS redirection, a TLS certificate and a CNI enforcing NetworkPolicy. The chart uses Kubernetes 1.27+ resources. Use a currently supported Kubernetes release. The gateway defaults to two pods, rolling updates, a disruption budget and CPU scaling from 2 to 6 pods. Metrics Server is needed for autoscaling. Disable autoscale.enabled when unavailable. Restrict who can deploy pods, read Secrets or exec inside this namespace. The single CPU model pod and its ReadWriteOnce model cache are not highly available. The model policy permits inbound access only from matching gateway pods within the namespace. Verify enforcement in staging.

### Build and publish your image

Use your own registry, immutable release tag and image digest. Authenticate with your registry using your normal secret manager. Run the test gates below before pushing. Only the operator runs these commands.

```bash
REGISTRY=registry.example.org/team
IMAGE="$REGISTRY/applykit-gateway:3.1.0"
docker build --pull -t "$IMAGE" .
docker push "$IMAGE"
docker inspect --format='{{index .RepoDigests 0}}' "$IMAGE"
kubectl config current-context
kubectl create namespace applykit --dry-run=client -o yaml | kubectl apply -f -
cp deploy/production.example.yaml values-private.yaml
```

For a new install edit values-private.yaml. Use the pushed image reference with its digest. Set your ingress class, hostname, secret and controller-specific timeouts and HTTPS redirect. Provision the TLS Secret in the applykit namespace, using cert-manager or your normal process. Set imagePullSecrets for private registries. Deploy without AI first.

```bash
helm lint deploy/chart -f values-private.yaml
helm template applykit deploy/chart -n applykit -f values-private.yaml | kubectl apply --dry-run=server -n applykit -f -
helm upgrade --install applykit deploy/chart --namespace applykit -f values-private.yaml --atomic --timeout 10m
kubectl -n applykit get pods,svc,ingress,hpa
kubectl -n applykit rollout status deployment/applykit-api
```

### Enable the private model

Generate access keys as in section 3. On each grant, rotation or revocation, update the mounted Secret from your authoritative list.

```bash
kubectl -n applykit create secret generic applykit-access --from-file=users.json=.private/access/users.json --dry-run=client -o yaml | kubectl apply --server-side -f -
```

Set ai.enabled to true and ai.existingSecret to applykit-access in values-private.yaml. Review CPU, memory, model name, volume size and storage class. The pod downloads a missing model on startup and checks that it is present before becoming ready. Permit model download and DNS or prepopulate the volume. The PVC is retained on uninstall. Use your cluster's storage and encryption policies. Secrets can take time to propagate to all pods. Verify revoked credentials against every replica and restart the gateway rollout if urgent.

```bash
helm upgrade applykit deploy/chart -n applykit -f values-private.yaml --atomic --timeout 30m
kubectl -n applykit rollout status deployment/applykit-model
kubectl -n applykit get pods,networkpolicy,pvc
curl -fsS https://YOUR_HOST/readyz
```

Do not create an Ingress for the model. Enforce namespace isolation and TLS between workloads if required by your threat model. The gateway and model communicate over private HTTP by default. Cluster mode and Compose each need their own copy of the access list.

## 6. Test gates and monitoring

```bash
npm ci
npx playwright-core install chromium --no-shell
npm run release
bash deploy/smoke.sh
bash deploy/check.sh
```

The release tests include offline extension workflows, two separate API credentials, credential rotation and expiry, malformed metadata, throttling, upstream timeout, browser opt-in and disconnection. The browser and Compose tests use simulated model responses. The Compose smoke test builds a test stack on loopback port 18787 and removes its isolated resources. The chart script uses Helm and kubeconform with Kubernetes 1.32 schemas. GitHub Actions runs these checks on pull requests and pushes without deploying anything. The release ZIP is dist/applykit-store.zip. Publish this file through the Chrome Web Store using GUIDE.md.

For a real model smoke test with a separate local Ollama process on port 11434, run `LIVE_MODEL=qwen2.5:0.5b node tools/smoke.mjs`. The script starts a temporary gateway and uses a fictional question. It does not connect to your deployed service. Verify the deployed path separately with the practice form and two independent browser profiles.

| Route or signal | Interpretation |
|---|---|
| GET /healthz | Gateway process can respond. |
| GET /readyz | Gateway accepts traffic and, in AI mode, can read the access list. Test inference separately. |
| GET /v1/session | Authenticated session check. No user profile returned. |
| POST /v1/match | Authenticated, bounded list of field descriptions. Response is a list of allowed keys or nulls. |
| 401 | Invalid, expired or revoked key. |
| 400, 413, 415 | Invalid payload, over 16 KiB, or wrong media type. |
| 429 | User or process capacity exhausted. Respect Retry-After. |
| 502, 503, 504 | Upstream failure, unavailable service, or model timeout. Ordinary local fill remains available. |

Monitor the minute-by-minute cumulative counter snapshots in gateway stdout, ingress status codes, request latency, container restarts, disk capacity, model memory and queue saturation. Counters reset on restart. Configure alerts at your monitoring provider. The gateway does not log prompts or tokens. Review proxy and inference server logs independently.

Limits default to 10 requests per user per calendar minute and two concurrent requests per gateway replica in the AI deployments. Each user can have one active inference on each replica. The quotas are per replica. Add edge abuse controls and cluster-wide quotas if strict total limits or billing are needed. Scaling the gateway does not increase model throughput. Load-test representative questions, establish latency and error targets and size inference before opening more invitations.

## 7. Staging and rollback checklist

- Confirm the public service uses a valid certificate and plain HTTP redirects to HTTPS. Verify 11434 is inaccessible externally and no real private data is in the example pages.
- Confirm separate users can work concurrently, a revoked key fails, and suggestions remain unchecked. Test page changes and offline mode. Verify both practice and live forms using only authorized fictional test data without submitting.
- Verify ingress timeouts, credential propagation, rolling updates, pod eviction, a stopped model and recovery. Test restoring access lists from backups and keep the most recent revocations.
- On Compose keep a copy of the previous image tag and Git revision. Return to the previous reviewed revision and run the same stack command with --build. Preserve .env and .private. Kubernetes operators can use `helm history applykit -n applykit` followed by `helm rollback applykit REVISION -n applykit --wait --timeout 15m`. Rollback does not restore a separately managed Secret or deleted volume.
- Store releases are independent. To restore previous extension code, submit it as a higher version. Review privacy disclosures and update the hosted policy every time the data path changes.
