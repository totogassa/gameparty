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
| Quem publica | dono e convidados como Editor | qualquer pessoa com conta grátis no GitHub, ou sem conta se o Firebase for ligado |
| Claude | responde dentro da página | copiar o pedido e colar a resposta |

Ver e jogar nunca pede conta. Ao **Publicar**, a pessoa escolhe entre **Todo mundo** e **Só meus amigos** (arquivo).

## Jogos online pelo GitHub

Sem Firebase, `mural.js` usa as issues deste repositório: **Todo mundo** abre uma issue já preenchida com o jogo, e o site
lista as issues abertas. Mandar de novo atualiza o jogo; fechar a issue mais nova tira do ar. O dono do repositório tira um
jogo impróprio fechando a issue dele. Curtidas e recordes, nesse modo, ficam só no aparelho de cada um.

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

## Mandar um jogo

**Mandar jogo**, em **Meus jogos**, gera um arquivo `.txt` com o jogo inteiro, ou um texto curto para colar em uma
mensagem. Quem recebe usa **Abrir jogo recebido**. Funciona sem Firebase.

## Controles de cada jogo

No estúdio, **Controles** deixa o dono do jogo escolher as teclas do computador, joystick, setas ou só o toque
no celular, e o botão de ação e o nome dele. A escolha fica em `ctl`, junto do jogo, e vai para todos ao publicar.
Quem entra vê um aviso com o que mudou naquele aparelho, uma vez por mudança; a lista fica também embaixo do jogo.

## Salas online

Todo jogo feito para o motor pode ser jogado em sala, com até 8 pessoas e um código de 4 letras. A página
(`app.js`, "salas online") cuida de quem está na sala, de quem comanda e dos pontos; o motor começa a partida
para todos com a mesma semente de sorteios, a mesma largura (800) e o mesmo passo de tempo. Vence quem fizer
mais pontos. Para os jogadores se verem na tela, o jogo usa `compartilhar()` e `jogadores()` (aba Comandos).

No claude.ai a ligação é a da própria página (capacidade `room`). No site é a mesma do Comila, `comila/online.js`,
que não depende do Firebase.

## Ligar o Firebase (opcional)

Com ele, publicar não pede conta e curtidas, recordes e amigos passam a valer entre aparelhos.

1. Em https://console.firebase.google.com crie um projeto (o plano grátis, Spark, serve).
2. Em **Authentication**, ative o método **Anônimo**. Em **Settings > Authorized domains**, adicione o domínio do site.
3. Em **Firestore Database**, crie o banco `(default)` no modo de produção. Na aba **Regras**, cole
   todo o conteúdo de `firestore.rules` e publique.
4. Em **Configurações do projeto**, adicione um app da Web e copie `projectId` e `apiKey` para
   `projeto` e `chave` em `config.js`. Eles podem ficar públicos; a proteção vem das regras.

## Tirar jogos impróprios

Como qualquer um publica, alguém precisa cuidar da festa. Abra o site, veja em **Meus jogos** o
"Seu número nesta festa" e, no Firestore, crie a coleção `donos` com um documento cujo ID é esse
número. O botão **Tirar da festa** passa a aparecer nos jogos dos outros. O número vale para aquele
navegador: limpar os dados do site cria outro.
