# Gameparty

Plataforma para criar jogos 2D, com o Claude ou programando, e jogar os dos outros.

- `index.html`, `estilo.css`, `app.js`: catálogo, página do jogo, estúdio e publicação
- `motor.js`: motor que roda junto com cada jogo em um iframe isolado, e a lista de comandos
- `jogos.js`, `capas/`: modelo inicial e os jogos da casa. O Comila entra como jogo com página própria (campo `fora`)
- `comila/`: o Comila, jogo 3D que abre dentro da plataforma
- `montar-claude.sh`: monta os arquivos da página do claude.ai, com a cópia do Comila que vai nela
- `ponte.js`: vai junto nessa cópia e liga o Comila à sala online aberta pela página
- `codemirror/`: editor de código (CodeMirror 5.65.16, licença MIT)
- `config.js`, `nuvem.js`, `firestore.rules`: banco de dados do site público (Firebase)

O Gameparty roda em dois lugares, cada um com o seu catálogo:

| | Página no claude.ai | Site (GitHub Pages) |
|---|---|---|
| Quem publica | dono e convidados como Editor | qualquer pessoa, com um nome de usuário do Gameparty |
| Claude | responde dentro da página | copiar o pedido e colar a resposta |

Ao **Publicar**, a pessoa escolhe entre **Todo mundo** e **Só meus amigos** (os amigos do Gameparty veem o jogo na hora).

## Perfis, amizades e jogos do site

`rede.js` guarda tudo em servidores públicos do protocolo Nostr, listados em `config.js`. Não há conta nem senha: cada
navegador cria um segredo (`gp.segredo`), e o que a pessoa grava vai assinado com ele (`assinatura.js`). O segredo pode ser
levado para outro aparelho em **Criar perfil > Usar meu perfil em outro aparelho**; se for perdido, o perfil não volta.

- Público: nome, tag, lista de amigos, curtidas, recordes e os jogos para **Todo mundo**.
- Embaralhado, só os amigos abrem: jogos **Só para amigos** e onde a pessoa está jogando.
- Cada navegador guarda uma cópia do que é da pessoa e manda de novo ao servidor que perder algo.

`mural.js` ainda mostra os jogos publicados como issues do GitHub, do jeito antigo, e lê os pedidos de retirada.

## Editar um jogo

Em **Meus jogos**, **Editar jogo** abre o estúdio; o que muda ali só vai para a festa ao publicar de novo.
**Nome e capa** vale na hora, também no jogo publicado, sem mexer no código. O autor também tem o botão
**Editar jogo** na página do próprio jogo.

## Montar sem IA

`montar.js` tem as peças (personagens, itens, inimigos, cenários, dificuldade) e cinco tipos de jogo. **Montar sem IA**
junta as escolhas em um código comum, que também pode ser mudado no estúdio. Não usa conta nem servidor.

## Desenhar os personagens

`desenho.js` é o editor de quadradinhos. Abre em **Montar sem IA** (**Desenhar o meu**) e no estúdio, em **Desenhos**, que
acha no código as listas de pixel art e deixa mudar cada uma, também em jogos programados ou feitos pelo Claude. A folha começa em 16 por 16 e a pessoa pode
trocar (8 a 32); `manterTamanho` ajusta o código para o personagem ocupar o mesmo espaço no jogo.

## Controles de cada jogo

No estúdio, **Controles** deixa o dono do jogo escolher as teclas do computador, joystick, setas ou só o toque
no celular, e o botão de ação e o nome dele. A escolha fica em `ctl`, junto do jogo, e vai para todos ao publicar.
Quem entra vê um aviso com o que mudou naquele aparelho, uma vez por mudança; a lista fica também embaixo do jogo.

## Salas online

Todo jogo feito para o motor pode ser jogado em sala, com um código de 4 letras. O autor escolhe
o máximo de pessoas por sala, de 1 a 10, ao publicar ou em Nome e capa (sem escolher, são 8; com 1, não há sala). A página
(`app.js`, "salas online") cuida de quem está na sala, de quem comanda e dos pontos; o motor começa a partida
para todos com a mesma semente de sorteios, a mesma largura (800) e o mesmo passo de tempo. Vence quem fizer
mais pontos. Para os jogadores se verem na tela, o jogo usa `compartilhar()` e `jogadores()` (aba Comandos).

No claude.ai a ligação é a da própria página (capacidade `room`). No site é a mesma do Comila, `comila/online.js`,
que não depende do Firebase.

## Ligar o Firebase (opcional)

Troca os servidores públicos por um banco só seu, com regras próprias. O site funciona sem ele.

1. Em https://console.firebase.google.com crie um projeto (o plano grátis, Spark, serve).
2. Em **Authentication**, ative o método **Anônimo**. Em **Settings > Authorized domains**, adicione o domínio do site.
3. Em **Firestore Database**, crie o banco `(default)` no modo de produção. Na aba **Regras**, cole
   todo o conteúdo de `firestore.rules` e publique.
4. Em **Configurações do projeto**, adicione um app da Web e copie `projectId` e `apiKey` para
   `projeto` e `chave` em `config.js`. Eles podem ficar públicos; a proteção vem das regras.

## Tirar jogos impróprios

Como qualquer um publica, alguém precisa cuidar da festa. Na página do jogo, **Denunciar** abre uma issue já preenchida. Se
quem cria a issue é o dono do repositório, o jogo (ou tudo daquela pessoa) some do site em alguns minutos; se é outra
pessoa, o dono recebe o aviso e faz o mesmo. Fechar a issue devolve o jogo.

### Com o Firebase

Abra o site, veja em **Meus jogos** o
"Seu número nesta festa" e, no Firestore, crie a coleção `donos` com um documento cujo ID é esse
número. O botão **Tirar da festa** passa a aparecer nos jogos dos outros. O número vale para aquele
navegador: limpar os dados do site cria outro.

## Ouro e jogos com preço

Quem joga um jogo grátis ganha 1 de ouro a cada 6 segundos, só enquanto mexe no jogo. Ao publicar, ou em **Nome e capa**, o autor
pode pôr um preço de até 9999; quem compra joga para sempre. O saldo é `ouro.ganho` mais
`ouro.vendas` menos a soma de `compras` e `presentes`, no registro `play` da pessoa. `vendas` sai das `compras` e dos `presentes` dos outros: cada um lê os
perfis públicos e soma o que pagaram pelos seus jogos. É só brincadeira: a conta é feita no navegador de cada um, então alguém que entende de programação consegue burlar.

**Dar de presente** (só em jogos com preço): quem dá paga e grava `presentes { para~autor~jogo: preço }`; o jogo abre para o amigo,
que guarda em `recebidos { autor~jogo: quem deu }`. Só vale entre amigos do Gameparty, e o autor recebe como em uma venda. O autor dá o próprio jogo sem pagar,
e isso não conta como venda.

## Antes de cada commit

Rode `sh versoes.sh`: marca a versão dos arquivos no `index.html`, para ninguém ficar com metade do site antiga.
