#!/bin/sh
# Bundles the dedicated server with Node itself, so hosts have nothing to install.
set -e
cd "$(dirname "$0")/.."; N=v22.12.0; rm -rf dist build; mkdir -p dist build; D=https://nodejs.org/dist/$N
curl -fsSL "$D/SHASUMS256.txt" -o build/sums
get() { curl -fsSL "$D/$1" -o "build/$1"; (cd build && grep " $1\$" sums | sha256sum -c -); }
base() { mkdir -p "build/$1"; cp -r web server licenses README.md "build/$1/"; }
get node-$N-win-x64.zip; base harrowfen-server-windows; unzip -q -p build/node-$N-win-x64.zip node-$N-win-x64/node.exe > build/harrowfen-server-windows/node.exe
printf '@echo off\r\ncd /d "%%~dp0"\r\nnode.exe server\\server.mjs %%*\r\npause\r\n' > build/harrowfen-server-windows/start-server.bat
(cd build && zip -qr ../dist/harrowfen-server-windows.zip harrowfen-server-windows)
for A in x64 arm64; do F=node-$N-linux-$A; get $F.tar.gz; base harrowfen-server-linux-$A; tar xzf build/$F.tar.gz -C build $F/bin/node; mv build/$F/bin/node build/harrowfen-server-linux-$A/node
  printf '#!/bin/sh\ncd "$(dirname "$0")"\nexec ./node server/server.mjs "$@"\n' > build/harrowfen-server-linux-$A/start-server.sh; chmod +x build/harrowfen-server-linux-$A/start-server.sh
  tar czf dist/harrowfen-server-linux-$A.tar.gz -C build harrowfen-server-linux-$A; done
ls -la dist
