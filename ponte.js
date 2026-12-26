// Vai junto só na cópia do Comila dentro da página do claude.ai (ver copiar-comila.sh).
// O jogo roda em um iframe que pode não enxergar window.claude da página. Então a página abre a sala
// (app.js, "ponte do Comila") e as duas trocam mensagens. Devolve a mesma interface da sala do Claude.
{
  const salas = new Map(), esperas = new Map(), quedas = [];
  let n = 0;
  const pedir = (t, dados, prazo) => new Promise((ok, falhou) => {
    const id = ++n, relogio = setTimeout(() => { esperas.delete(id); falhou({ code: 'upstream_error', message: 'sem resposta' }); }, prazo);
    esperas.set(id, m => { clearTimeout(relogio); if (m.erro) falhou(m.erro); else ok(m); });
    parent.postMessage({ ponte: 1, t, id, ...dados }, '*');
  });
  addEventListener('message', e => {
    const m = e.data; if (e.source !== parent || m?.ponte !== 1) return;
    if (m.t === 'resposta') { esperas.get(m.id)?.(m); esperas.delete(m.id); }
    if (m.t === 'gente') salas.get(m.sala)?.(m.gente);
    if (m.t === 'caiu') quedas.forEach(f => f(m.erro));
  });
  window.COMILA_PONTE = async () => {
    const r = await pedir('abrir', {}, 70000); if (!r.tem) return null;
    return {
      onConnection(_, caiu) { if (caiu) quedas.push(caiu); },
      async join(nome) {
        const { sala, gente } = await pedir('entrar', { nome }, 15000);
        let meu = {}, lista = gente, visto = null, aberta = true;
        salas.set(sala, l => { lista = l; visto = null; });
        return {
          // O que é meu aparece na hora, sem esperar a volta.
          peers: () => visto ||= Object.freeze(lista.map(p => p.sameTab ? { ...p, presence: meu } : p)),
          async presence(p) {
            meu = { ...meu, ...p }; for (const k in meu) if (meu[k] === null) delete meu[k];
            visto = null; parent.postMessage({ ponte: 1, t: 'estado', sala, p }, '*');
          },
          connected: () => aberta,
          async leave() { aberta = false; salas.delete(sala); parent.postMessage({ ponte: 1, t: 'sair', sala }, '*'); }
        };
      }
    };
  };
}
