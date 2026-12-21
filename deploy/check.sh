#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
helm lint deploy/chart
helm template applykit deploy/chart | kubeconform -strict -summary -kubernetes-version 1.32.0
helm template applykit deploy/chart --set ai.enabled=true --set ai.existingSecret=applykit-access --set ingress.enabled=true --set ingress.host=apply.example.org --set ingress.className=example --set ingress.tlsSecret=applykit-tls | kubeconform -strict -summary -kubernetes-version 1.32.0
if helm template applykit deploy/chart --set ai.enabled=true >/dev/null 2>&1; then echo 'Missing secret accepted'; exit 1; fi
