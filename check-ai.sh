set -eu
mkdir -p scratch/testbuild
cp -R ApplyKit/. scratch/testbuild/
node -e "const path='./scratch/testbuild/manifest.json', m=require(path);m.host_permissions=['https://apply.example.org/*','http://127.0.0.1/*'];require('fs').writeFileSync(path,JSON.stringify(m))"
node ai-test.mjs
