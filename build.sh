#!/bin/bash
# Uso: build.sh <pasta com o Electron win32-x64 extraído> <pasta do pacote @koromix/koffi-win32-x64>
set -e
cd "$(dirname "$0")"; ROOT=$PWD; OUT=$ROOT/dist/Moldura
rm -rf dist; mkdir -p "$OUT"; cp -r "$1"/. "$OUT"; rm -f "$OUT/resources/default_app.asar"
A="$OUT/resources/app"; mkdir -p "$A/node_modules/@koromix/koffi-win32-x64"
cp -r src package.json "$A/"
mkdir -p "$A/node_modules/koffi"; cp -r node_modules/koffi/{package.json,index.cjs,index.js,indirect.cjs,indirect.js,LICENSE.txt,src,lib} "$A/node_modules/koffi/" 
cp -r "$2"/. "$A/node_modules/@koromix/koffi-win32-x64/"; rm -f "$A/node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.lib"
(cd "$OUT/locales" && ls | grep -vE '^(pt-BR|en-US)\.pak$' | xargs rm -f)
node brand.mjs "$OUT/electron.exe" "$OUT/Moldura.exe"; rm "$OUT/electron.exe"
VERSION=$(node -p "require('./package.json').version")
makensis -V2 -INPUTCHARSET UTF8 -DVERSION="$VERSION" installer.nsi
