#!/bin/sh
# Rode antes de cada commit. Marca no index.html a versão de cada arquivo (?v=...), para o navegador
# nunca juntar a página nova com um arquivo antigo que ele guardou.
set -e
cd "$(dirname "$0")"
for f in $(grep -oE '(src|href)="[a-z/]+\.(js|css)' index.html | cut -d'"' -f2); do
  v=$(sha256sum "$f" | cut -c1-8)
  sed -i -E "s#\"$f(\?v=[0-9a-f]+)?\"#\"$f?v=$v\"#" index.html
done
