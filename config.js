// Onde ficam os perfis, as amizades e os jogos do site: servidores públicos e gratuitos (veja rede.js). Vazio desliga.
const GAMEPARTY_REDE = ['wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub', 'wss://relay.nostr.net', 'wss://relay.damus.io'];
// Repositório do GitHub usado para tirar jogos impróprios, e onde estão os jogos publicados do jeito antigo (veja mural.js).
const GAMEPARTY_MURAL = 'totogassa/gameparty';
// Opcional: banco de dados Firebase no lugar da rede. Preencha seguindo o README.
// Estes dois valores não são senhas: quem protege os dados são as regras em firestore.rules.
const GAMEPARTY_NUVEM = { projeto: '', chave: '' };
