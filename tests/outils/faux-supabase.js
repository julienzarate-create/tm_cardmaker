// Faux Supabase pour les essais du compte (js/compte.js, js/synchro.js) : un vrai petit serveur local, tout en mémoire. AUCUN appel réel.
// Mêmes réponses que supabase/installation.sql : si une fonction change là-bas, la changer ici aussi.
// La page l'appelle à la place du vrai (REDIRECTION, à poser avec addInitScript). `coupe` = vrai : internet coupé.
'use strict';
const http = require('http');
const REEL = 'https://ysiqqrastymmauojizrm.supabase.co';

function memoire() {
  const lignes = new Map(), fichiers = new Map(), aEffacer = new Set(), cles = new Map(); let ordre = 0;
  const rpc = {
    tm_ecrire(u, a) {
      const k = u + '|' + a.p_cle, l = lignes.get(k); let f = a.p_fichiers, c = a.p_contenu;
      if (l && l.version !== a.p_base) return l.empreinte === a.p_empreinte && l.supprime === a.p_supprime ? { etat: 'ok', version: l.version, liberes: [] } : { etat: 'conflit', ligne: l };
      const anciens = l ? l.fichiers : [];
      if (a.p_supprime) { f = anciens; c = l ? l.contenu : null; } else {
        const att = f.filter(x => aEffacer.has(u + '/' + x)); if (att.length) return { etat: 'attendre', fichiers: att };
        const man = f.filter(x => !fichiers.has(u + '/' + x)); if (man.length) return { etat: 'manquants', fichiers: man };
      }
      const n = { proprietaire: u, cle: a.p_cle, version: l ? l.version + 1 : 1, ordre: ++ordre, empreinte: a.p_empreinte, contenu: c, fichiers: f, supprime: a.p_supprime, appareil: a.p_appareil, modifie: new Date().toISOString() };
      lignes.set(k, n);
      const libres = anciens.filter(x => ![...lignes.values()].some(e => e.proprietaire === u && e.fichiers.includes(x))); libres.forEach(x => aEffacer.add(u + '/' + x));
      return { etat: 'ok', version: n.version, liberes: libres };
    },
    tm_effaces(u, a) { a.p_fichiers.forEach(x => aEffacer.delete(u + '/' + x)); return null; },
    tm_menage(u) { return { effacer: [...aEffacer].filter(x => x.startsWith(u)).map(x => x.split('/')[1]), absents: [...lignes.values()].filter(l => l.proprietaire === u && !l.supprime && l.fichiers.some(f => !fichiers.has(u + '/' + f))).map(l => l.cle) }; },
    tm_place(u) { let n = 0; fichiers.forEach((b, k) => { if (k.startsWith(u)) n += b.length; }); return n; },
    tm_cle_ecrire(u, a) { cles.set(u + a.p_nom, a.p_valeur); return null; },
    tm_cle_lire(u, a) { const v = cles.get(u + a.p_nom); return v === undefined ? null : v; }
  };
  return { lignes, fichiers, cles, rpc: async (u, nom, a) => rpc[nom](u, a), lire: async u => [...lignes.values()].filter(l => l.proprietaire === u) };
}

module.exports = async function (fond) {
  const b = fond || memoire(), comptes = new Map(), demandes = [], S = { b, comptes, demandes, coupe: false, envois: 0, occupe: 0 };
  const jeton = u => ['e30', Buffer.from(JSON.stringify({ sub: u.id, exp: 4e9, aud: 'authenticated' })).toString('base64url'), 'c2lnbg'].join('.');
  const session = u => ({ access_token: jeton(u), token_type: 'bearer', expires_in: 3600, expires_at: 4e9, refresh_token: 'r-' + u.id, user: { id: u.id, email: u.email, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-12-29T00:00:00Z' } });
  S.session = email => session(comptes.get(email));
  const srv = http.createServer((q, r) => {
    const m = []; q.on('data', x => m.push(x)); q.on('end', async () => {
      const corps = Buffer.concat(m), u = new URL(q.url, 'http://x'), p = u.pathname;
      const rep = (st, o, h) => { r.writeHead(st, Object.assign({ 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, prefer, x-upsert, cache-control, range, x-supabase-api-version, accept-profile, content-profile, x-retry-count', 'access-control-allow-methods': '*, GET, HEAD, POST, PUT, DELETE', 'access-control-expose-headers': '*, content-range', 'content-type': 'application/json' }, h || {})); r.end(Buffer.isBuffer(o) ? o : o === undefined ? '' : JSON.stringify(o)); };
      if (S.coupe) { q.socket.destroy(); return; }
      if (q.method === 'OPTIONS') return rep(204);
      try {
        const o = /json/.test(q.headers['content-type'] || '') && corps.length ? JSON.parse(corps) : {}, t = /^Bearer (.+)$/.exec(q.headers.authorization || '');
        let moi = null; try { moi = JSON.parse(Buffer.from(t[1].split('.')[1], 'base64url')).sub; } catch (e) { moi = null; }
        if (p.startsWith('/auth/v1/')) {
          const quoi = p.slice(9); demandes.push(quoi);
          if (quoi === 'signup') { if (comptes.has(o.email)) return rep(422, { code: 'user_already_exists', msg: 'User already registered' }); comptes.set(o.email, { id: '00000000-0000-4000-8000-00000000000' + (comptes.size + 1), email: o.email, mdp: o.password }); return rep(200, session(comptes.get(o.email))); }
          if (quoi === 'token') { const c = o.refresh_token ? [...comptes.values()].find(x => 'r-' + x.id === o.refresh_token) : comptes.get(o.email); return c && (o.refresh_token || c.mdp === o.password) ? rep(200, session(c)) : rep(400, { code: 'invalid_credentials', msg: 'Invalid login credentials' }); }
          if (quoi === 'recover') return rep(200, {});
          const c = [...comptes.values()].find(x => x.id === moi); if (!c) return rep(401, { code: 'no_authorization', msg: 'x' });
          if (quoi === 'user') { if (q.method === 'PUT' && o.password) c.mdp = o.password; return rep(200, session(c).user); }
          return rep(204);
        }
        if (!moi) return rep(401, { message: 'JWT' });
        if (p.startsWith('/rest/v1/rpc/')) { const v = await b.rpc(moi, p.slice(13), o); return rep(200, p.endsWith('/tm_place') ? Number(v) + S.occupe : v); }
        if (p === '/rest/v1/tm_elements') {
          let l = await b.lire(moi); const s = u.searchParams;
          if (s.get('ordre') && /^gt/.test(s.get('ordre'))) l = l.filter(x => Number(x.ordre) > Number(s.get('ordre').slice(3)));
          if (s.get('supprime')) l = l.filter(x => !x.supprime);
          const c = s.get('cle');
          if (c && c.startsWith('eq.')) l = l.filter(x => x.cle === c.slice(3));
          if (c && c.startsWith('like.')) { const e = c.slice(5).replace(/\\_/g, '_').replace(/%$/, ''); l = l.filter(x => x.cle.startsWith(e)); }
          l.sort((x, y) => x.ordre - y.ordre); const n = l.length; if (s.get('limit')) l = l.slice(0, Number(s.get('limit')));
          return rep(200, q.method === 'HEAD' ? undefined : l, { 'content-range': '0-' + n + '/' + n });
        }
        const f = /^\/storage\/v1\/object\/(?:authenticated\/)?tm-donnees(?:\/(.+))?$/.exec(p);
        if (f) {
          if (q.method === 'DELETE') { o.prefixes.forEach(x => b.fichiers.delete(x)); if (b.effacer) await b.effacer(moi, o.prefixes); return rep(200, []); }
          if (f[1].split('/')[0] !== moi) return rep(400, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
          if (q.method === 'POST') {
            if (b.fichiers.has(f[1])) return rep(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
            // Corps « multipart » : le fichier est entre la dernière fin d'en-têtes et la dernière frontière.
            const bord = Buffer.from('\r\n--' + /boundary=(.+)$/.exec(q.headers['content-type'])[1]), fin = corps.lastIndexOf(bord), pos = corps.indexOf('\r\n\r\n', corps.indexOf('name=""')) + 4;
            const octets = Buffer.from(corps.subarray(pos, fin)); b.fichiers.set(f[1], octets); S.envois++; if (b.ajouter) await b.ajouter(moi, f[1], octets.length); return rep(200, { Key: f[1], Id: 'x', path: f[1] });
          }
          const x = b.fichiers.get(f[1]); return x ? rep(200, x, { 'content-type': 'application/octet-stream' }) : rep(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        }
        rep(404, { message: p });
      } catch (e) { console.error('[faux-supabase]', p, e); rep(500, { message: String(e) }); }
    });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  S.url = 'http://127.0.0.1:' + srv.address().port; S.fermer = () => { srv.closeAllConnections(); srv.close(); };
  S.redirection = `(() => { const f = window.fetch; window.fetch = function (u, o) { const s = typeof u === 'string' ? u : u.url || String(u); return s.startsWith(${JSON.stringify(REEL)}) ? f.call(window, s.replace(${JSON.stringify(REEL)}, ${JSON.stringify(S.url)}), o) : f.call(window, u, o); }; })();`;
  return S;
};
