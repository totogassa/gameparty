#!/bin/sh
# Monta em $1 os arquivos da página do Gameparty no claude.ai. A cópia do Comila que vai nela
# ganha uma linha a mais: carrega ponte.js, que liga o jogo à sala online aberta pela página.
set -e
cd "$(dirname "$0")"
mkdir -p "$1/comila"
cp -r index.html estilo.css app.js motor.js jogos.js desenho.js montar.js config.js nuvem.js mural.js rede.js assinatura.js capas codemirror "$1/"
cp comila/*.js ponte.js "$1/comila/"
rm "$1/comila/trystero.min.js"
sed 's|<script src="three.min.js">|<script src="ponte.js"></script>&|' comila/index.html > "$1/comila/index.html"
grep -q ponte.js "$1/comila/index.html"
# No claude.ai cada versão já vem inteira: sem ?v= e sem o recarregar.
sed -i -E -e 's/\?v=[0-9a-f]+"/"/' -e '/<script id="socorro">/,/<\/script>/d' "$1/index.html"
