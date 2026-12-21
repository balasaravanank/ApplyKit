#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
output="$PWD/dist/applykit-store.zip"
tmpdir=$(mktemp -d "$PWD/dist/pack.XXXXXXXX")
trap 'if [[ -f "$tmpdir/build.zip" ]]; then unlink "$tmpdir/build.zip"; fi; rmdir "$tmpdir"' EXIT
(
 cd ApplyKit
 files=(manifest.json icon.png README.txt auto.js fields.js fill.js local.js parse.js popup.css popup.html popup.js profile.html profile.js settings.js shared.js style.css vendor/{fflate.js,fflate-LICENSE,inter.woff2,inter-LICENSE,pdf.min.mjs,pdf.worker.min.mjs,pdfjs-dist-LICENSE})
 for file in "${files[@]}"; do
   [[ -f "$file" && ! -L "$file" ]] || { echo "Missing or linked asset $file"; exit 1; }
   if [[ "$file" == *.js && "$file" != vendor/* ]]; then node --check "$file"; fi
 done
 node -e 'const m=require("./manifest.json");if(m.manifest_version!==3 || m.description.length>132 || m.version!==require("../package.json").version)throw Error("Check manifest or version mismatch")'
 zip -q -X "$tmpdir/build.zip" "${files[@]}"
)
unzip -tq "$tmpdir/build.zip"
unzip -p "$tmpdir/build.zip" manifest.json | cmp - ApplyKit/manifest.json
mv "$tmpdir/build.zip" "$output"
echo "$output"
