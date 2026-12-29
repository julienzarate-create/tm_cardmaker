// ============================================================
// Compte et synchro, 4 sur 4 : CONNEXION et fenêtre « Mon compte ». Le compte est facultatif : sans lui, le site marche exactement comme avant.
//  - Bouton « Connexion » à côté de ⚙️ : Google, ou e-mail + mot de passe (« Mot de passe oublié ? »). Connecté, il dit l'état : « Synchronisé »,
//    « Synchronisation… », « Hors ligne », « À régler » (une carte modifiée sur deux ordinateurs).
//  - Première connexion : compte vide = « Envoyer mes cartes sur mon compte » (RAW de sécurité proposé d'abord) ; ordinateur vide = téléchargement ;
//    les deux pleins = « Réunir les deux ». Rien n'est jamais supprimé ici par ces trois étapes.
//  - La bibliothèque de Supabase (externe/) n'est chargée que si on se connecte. Adresse et clé PUBLIQUES du projet : ce sont les règles de
//    supabase/installation.sql qui protègent les données. La clé secrète ne doit JAMAIS être écrite dans le site.
// ============================================================
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var ADRESSE = 'https://ysiqqrastymmauojizrm.supabase.co', CLE_PUBLIQUE = 'sb_publishable_lT37_Sp8YMZti5B_rCuk_Q_56mvryN8', SESSION = 'compte_supabase', BIBLIO = 'externe/supabase-2.121.0.js';
  var M = window.TMSynchro, sb = null, _charge = null, moi = null, vue = 'connexion', info = '', faute = '', occupe = false, avance = null, V = {}, recup = /[#&]type=recovery/.test(location.hash);
  function el(id) { return document.getElementById(id); }
  function pl(n, mot) { return n.toLocaleString('fr-FR') + ' ' + mot + (n > 1 && !/s$/.test(mot) ? 's' : ''); }
  function detail(o) { return [o.series && pl(o.series, 'série'), o.cartes && pl(o.cartes, 'carte'), o.images && pl(o.images, 'image')].filter(Boolean).join(', ') || 'des réglages, mais aucune carte'; }
  function mo(o) { return o < 1048576 ? 'moins de 1 Mo' : o < 1e9 ? Math.round(o / 1048576).toLocaleString('fr-FR') + ' Mo' : (o / 1e9).toFixed(1).replace('.', ',') + ' Go'; }
  function picto(d) { return '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var PICTOS = {
    personne: picto('<circle cx="10" cy="6.5" r="3.5"/><path d="M3 17.5c.6-4 3.4-6 7-6s6.400 2 7 6"/>'), ok: picto('<path d="M3.500 10.500l4.200 4.200 8.800-9.200"/>'),
    tourne: picto('<path d="M16.500 10a6.500 6.500 0 1 1-2-4.700M16.500 2.500v4h-4"/>'), coupe: picto('<path d="M3 3l14 14M5.500 14.500h8M6 8a4 4 0 0 0-.5 6.500M9 5.200a4.500 4.500 0 0 1 5.500 3.800 3 3 0 0 1 2.200 4"/>'), alerte: picto('<path d="M10 3l7.500 13.500h-15zM10 8.500v3.500M10 14.300v.1"/>')
  };

  // ---------- Bibliothèque et session ----------
  function charger() {
    return _charge || (_charge = new Promise(function (ok, ko) {
      var s = document.createElement('script'); s.src = BIBLIO; s.onload = ok; s.onerror = function () { _charge = null; ko(new Error('La connexion n’a pas pu se charger. Vérifie internet, puis réessaie.')); }; document.head.appendChild(s);
    }).then(function () {
      sb = window.supabase.createClient(ADRESSE, CLE_PUBLIQUE, { auth: { storageKey: SESSION, flowType: 'implicit', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } });
      // Rien d'autre que la bibliothèque ne doit tourner dans cet appel : la suite part juste après.
      sb.auth.onAuthStateChange(function (quoi, session) { setTimeout(function () { change(quoi, session); }, 0); });
    }));
  }
  function change(quoi, session) {
    var u = session && session.user;
    if (u && recup) { moi = u; if (vue !== 'nouveau') montrer('nouveau'); maj(); return; }   // lien « mot de passe oublié » : d'abord le nouveau
    if (!u) { if (!moi) return; moi = null; M.arreter(); vue = 'connexion'; maj(); rendre(); return; }
    if (moi && moi.id === u.id) { moi = u; return; }
    moi = u; maj();
    M.demarrer(sb, u.id).then(function () { if (M.relie()) { if (vue === 'connexion') vue = 'compte'; rendre(); return M.tour(); } return premiere(); }).catch(signaler);
  }
  function signaler(e) { console.warn('[TM] compte', e); faute = traduire(e); occupe = false; rendre(); }
  function traduire(e) {
    var c = String(e && e.code || ''), m = String(e && e.message || e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Pas de réponse du compte. Vérifie internet, puis réessaie.';
    if (c === 'invalid_credentials' || /Invalid login/i.test(m)) return 'E-mail ou mot de passe incorrect.';
    if (c === 'email_not_confirmed' || /not confirmed/i.test(m)) return 'Ton adresse n’est pas encore confirmée : clique sur le lien reçu par e-mail.';
    if (c === 'user_already_exists' || /already registered/i.test(m)) return 'Un compte existe déjà avec cette adresse : clique sur « Se connecter ».';
    if (c === 'weak_password' || /Password should/i.test(m)) return 'Mot de passe trop court ou trop simple : 8 caractères au moins.';
    if (c === 'same_password') return 'C’est déjà ton mot de passe actuel : choisis-en un autre.';
    if (c === 'signup_disabled' || /signups? (is |are )?(not allowed|disabled)/i.test(m)) return 'La création de compte est fermée dans Supabase.';
    if (c === 'over_email_send_rate_limit' || /rate limit/i.test(m)) return 'Trop d’e-mails demandés : réessaie dans une heure.';
    if (c === 'email_address_not_authorized' || /not authorized/i.test(m)) return 'Supabase n’envoie pas d’e-mail à cette adresse (voir le guide, partie « E-mails »).';
    if (c === 'validation_failed' && /provider/i.test(m) || /provider is not enabled/i.test(m)) return 'La connexion Google n’est pas encore activée dans Supabase (voir le guide).';
    if (/valid(ate)? email|invalid format/i.test(m)) return 'Cette adresse e-mail n’est pas valable.';
    return m;
  }
  function verif(r) { if (r.error) throw r.error; return r.data; }
  function retour() { return location.origin + location.pathname; }

  // ---------- Première connexion de cet ordinateur ----------
  function premiere() {
    faute = ''; info = ''; montrer('lecture');
    return Promise.all([M.inventaire(), M.inventaireCompte()]).then(function (r) {
      V.ici = r[0]; V.la = r[1];
      var ici = V.ici.series + V.ici.cartes + V.ici.images + V.ici.autres > 0;
      if (!V.la.total) { if (ici) { montrer('envoi'); peser(); return; } return M.premier(suivi('Préparation du compte'), true).then(function () { montrer('compte'); }); }
      if (!ici) return recuperer();
      montrer('reunion'); peser();
    });
  }
  function peser() { V.poids = null; M.peser().then(function (p) { V.poids = p; rendre(); }, function (e) { console.warn('[TM] compte', e); }); }
  function blocPoids() {
    var p = V.poids; if (!p) return '<p class="cpt-petit">Calcul du poids de tes cartes…</p>';
    var t = p.essentiel + p.reste, h = '<ul><li>Cartes, illustrations, séries et réglages : <b>' + mo(p.essentiel) + '</b></li><li>Propositions, images générées et journaux : <b>' + mo(p.reste) + '</b></li></ul>';
    if (p.essentiel > M.PLACE * 4) return h + '<p class="cpt-faute">Tes cartes sont trop lourdes pour le 1 Go gratuit de ton compte : elles ne partiront peut-être pas toutes. Supprime d’abord d’anciennes cartes dans « Mes cartes ».</p>';
    if (p.leger) return h + '<p class="cpt-info">Ton compte gratuit contient 1 Go : tes illustrations partent en version allégée, très haute qualité. Les originaux restent sur cet ordinateur et dans tes RAW.</p>';
    return h + (t > M.PLACE * 0.85 ? '<p class="cpt-info">Ton compte gratuit contient 1 Go. Tes cartes partent d’abord, puis le reste tant qu’il y a de la place. Ce qui ne rentre pas reste sur cet ordinateur.</p>' : '');
  }
  function laisses(n) { return n ? '<p class="cpt-info">' + pl(n, 'élément') + ' (propositions, images générées, journaux) ' + (n > 1 ? 'restent' : 'reste') + ' seulement sur cet ordinateur, faute de place. Tes cartes, elles, sont bien envoyées.</p>' : ''; }
  function suivi(titre) {
    avance = { titre: titre, fait: 0, total: 0, n: { series: 0, cartes: 0, images: 0 }, ok: 0 };
    return { debut: function (sens, l) { avance.sens = sens; avance.fait = 0; avance.total = l.length; barre(); },
      un: function (f, t, cle) { avance.fait = f; avance.total = t; if (cle) { var g = M.genre(cle); if (g in avance.n) avance.n[g]++; } barre(); } };
  }
  function lancer(fn, titre, fin) {
    faute = ''; var s = suivi(titre); montrer('avance');
    return fn(s).then(function () { return M.inventaireCompte(); }).then(function (la) { V.la = la; V.fin = fin; V.reste = M.etat(); montrer('bilan'); }).catch(function (e) { faute = traduire(e); montrer(M.relie() ? 'compte' : vue === 'avance' ? V.avant || 'compte' : vue); });
  }
  function recuperer() { return lancer(function (s) { return M.premier(s, false); }, 'Téléchargement de tes cartes', 'recu'); }
  function envoyer() { V.avant = 'envoi'; return enregistrer().then(function () { return lancer(function (s) { return M.premier(s, true); }, 'Envoi de tes cartes', 'envoye'); }); }
  function reunir() { V.avant = 'reunion'; return enregistrer().then(function () { return lancer(function (s) { return M.premier(s, true); }, 'Réunion des deux', 'reuni'); }); }
  function enregistrer() { return window.TMCartes ? TMCartes.enregistrer() : Promise.resolve(); }
  function raw() {
    return enregistrer().then(function () { return TMCartes.liste(); }).then(function (l) { return TMExportSerie.rawDeTout(l.filter(function (c) { return c.json && !c.attente; })); }).then(function (r) {
      if (!r) return;
      V.raw = r.complet; faute = r.complet || r.annule ? '' : r.ok + ' RAW enregistrés sur ' + r.total + '. Non enregistrés : ' + r.erreurs.slice(0, 4).map(function (x) { return (x.nom ? x.nom + ' (' : '(') + x.texte + ')'; }).join(', ') + '.';
      info = r.complet ? pl(r.ok, 'RAW') .replace('RAWs', 'RAW') + ' enregistré' + (r.ok > 1 ? 's' : '') + ' ' + r.ou + '.' : r.annule ? 'Export annulé.' : ''; rendre();
    });
  }

  // ---------- Fenêtre ----------
  function bati() {
    var o = el('compte-overlay'); if (o) return o;
    o = document.createElement('div'); o.className = 'overlay hidden'; o.id = 'compte-overlay';
    o.innerHTML = '<div class="modal cpt-modal" role="dialog" aria-modal="true" aria-label="Mon compte"><button type="button" class="fen-x" title="Fermer (Échap)" aria-label="Fermer">✕</button><div id="compte-corps"></div><button type="button" id="compte-close" style="display:none"></button></div>';
    document.body.appendChild(o);
    o.querySelector('.fen-x').onclick = el('compte-close').onclick = function () { o.classList.add('hidden'); info = faute = ''; };
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-cpt]'); if (b && !b.disabled) agir(b.getAttribute('data-cpt'), b); });
    o.addEventListener('submit', function (e) { e.preventDefault(); valider(e.target); });
    return o;
  }
  function visible() { var o = el('compte-overlay'); return !!o && !o.classList.contains('hidden'); }
  function montrer(v) { vue = v; bati().classList.remove('hidden'); rendre(); }
  function ouvrir() {
    info = faute = '';
    if (moi && vue === 'connexion') vue = 'compte';
    if (vue === 'bilan' || vue === 'conflits') vue = 'compte';
    if (moi && vue === 'compte' && M.relie()) { if (M.etat().conflits) { voirConflits(); return; } M.place().then(function (p) { V.place = p; rendre(); }, function () { /* hors ligne : pas de jauge */ }); }
    montrer(vue); if (!moi) charger().catch(signaler);
  }
  function bouton(a, texte, plein, titre) { return '<button type="button" class="btn ' + (plein ? 'btn-p' : 'btn-g') + '" data-cpt="' + a + '"' + (occupe ? ' disabled' : '') + (titre ? ' title="' + esc(titre) + '"' : '') + '>' + texte + '</button>'; }
  function champ(nom, titre, type, auto) { return '<label>' + titre + '<input name="' + nom + '" type="' + type + '" autocomplete="' + auto + '" required' + (type === 'password' && auto === 'new-password' ? ' minlength="8"' : '') + ' value="' + (type === 'email' ? esc(V.email || '') : '') + '"></label>'; }
  function messages() { return (faute ? '<p class="cpt-faute" role="alert">' + esc(faute) + '</p>' : '') + (info ? '<p class="cpt-info" role="status">' + esc(info) + '</p>' : ''); }
  function blocRaw() {
    return '<div class="cpt-raw"><div><b>D’abord, une copie de sécurité</b><small>Le RAW de toutes tes cartes, dans un dossier de ton ordinateur.</small></div>' + bouton('raw', V.raw ? 'Refaire' : 'Enregistrer tous les RAW', !V.raw) + '</div>';
  }
  var VUES = {
    connexion: function () {
      return '<h3>Connexion</h3><p>Retrouve tes cartes, tes images et tes réglages sur tous tes ordinateurs. Le site marche aussi sans compte.</p>' +
        '<button type="button" class="cpt-google" data-cpt="google"' + (occupe ? ' disabled' : '') + '><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.6 9.200c0-.6-.1-1.200-.2-1.700H9v3.300h4.800a4.100 4.100 0 0 1-1.800 2.700v2.200h2.900c1.700-1.600 2.700-3.900 2.700-6.500z"/><path fill="#34A853" d="M9 18c2.400 0 4.500-.8 6-2.200l-2.900-2.200a5.400 5.400 0 0 1-8.100-2.900H1v2.300A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M4 10.700a5.400 5.400 0 0 1 0-3.400V5H1a9 9 0 0 0 0 8z"/><path fill="#EA4335" d="M9 3.600c1.300 0 2.500.5 3.400 1.300L15 2.300A9 9 0 0 0 1 5l3 2.300A5.400 5.400 0 0 1 9 3.600z"/></svg>Continuer avec Google</button>' +
        '<div class="cpt-ou"><span>ou</span></div>' + messages() +
        '<form data-f="connexion">' + champ('email', 'E-mail', 'email', 'email') + champ('mdp', 'Mot de passe', 'password', 'current-password') +
        '<button type="submit" class="btn btn-p"' + (occupe ? ' disabled' : '') + '>Se connecter</button></form><div class="cpt-liens"><button type="button" data-cpt="vers-creer">Créer un compte</button><button type="button" data-cpt="vers-oubli">Mot de passe oublié ?</button></div>';
    },
    creer: function () {
      return '<h3>Créer un compte</h3>' + messages() + '<form data-f="creer">' + champ('email', 'E-mail', 'email', 'email') + champ('mdp', 'Mot de passe (8 caractères au moins)', 'password', 'new-password') +
        '<button type="submit" class="btn btn-p"' + (occupe ? ' disabled' : '') + '>Créer le compte</button></form><div class="cpt-liens"><button type="button" data-cpt="vers-connexion">J’ai déjà un compte</button></div>';
    },
    oubli: function () {
      return '<h3>Mot de passe oublié</h3><p>Tu reçois un e-mail avec un lien. Il ouvre le site, qui te demande un nouveau mot de passe.</p>' + messages() + '<form data-f="oubli">' + champ('email', 'E-mail', 'email', 'email') +
        '<button type="submit" class="btn btn-p"' + (occupe ? ' disabled' : '') + '>Envoyer le lien</button></form><div class="cpt-liens"><button type="button" data-cpt="vers-connexion">Retour</button></div>';
    },
    nouveau: function () {
      return '<h3>Nouveau mot de passe</h3>' + messages() + '<form data-f="nouveau">' + champ('mdp', 'Nouveau mot de passe (8 caractères au moins)', 'password', 'new-password') + '<button type="submit" class="btn btn-p"' + (occupe ? ' disabled' : '') + '>Enregistrer</button></form>';
    },
    lecture: function () { return '<h3>Mon compte</h3>' + (faute ? messages() + '<div class="mact">' + bouton('deconnexion', 'Se déconnecter') + bouton('relire', 'Réessayer', true) + '</div>' : '<p>Lecture du compte…</p>'); },
    envoi: function () {
      return '<h3>Envoyer mes cartes sur mon compte</h3><p>Cet ordinateur contient ' + detail(V.ici) + '. Rien n’est supprimé ici.</p>' + blocPoids() + blocRaw() + messages() +
        '<div class="mact">' + bouton('plus-tard', 'Plus tard') + bouton('envoyer', V.raw ? 'Envoyer mes cartes sur mon compte' : 'Envoyer sans copie de sécurité', !!V.raw) + '</div>';
    },
    reunion: function () {
      return '<h3>Réunir les deux</h3><p>Cet ordinateur et ton compte contiennent tous les deux des cartes.</p><ul><li>Cet ordinateur : ' + detail(V.ici) + '</li><li>Ton compte : ' + detail(V.la) + '</li></ul>' +
        '<p>Tout est gardé des deux côtés. Si une même carte est différente, le site te demande quelle version garder. Pour un réglage simple (une case, un choix), celui du compte est pris.</p>' + blocPoids() + blocRaw() + messages() +
        '<div class="mact">' + bouton('plus-tard', 'Plus tard') + bouton('reunir', V.raw ? 'Réunir les deux' : 'Réunir sans copie de sécurité', !!V.raw) + '</div>';
    },
    avance: function () { return '<h3>' + esc(avance.titre) + '</h3><p id="cpt-ou"></p><div class="cpt-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="cpt-petit">Laisse cette page ouverte. Si elle se ferme, l’envoi reprend où il en était.</p>'; },
    bilan: function () {
      var r = V.reste, n = avance.n, rates = (r.rates || []).length, titre = { recu: 'Tes cartes sont là', envoye: 'Tes cartes sont sur ton compte', reuni: 'Tout est réuni' }[V.fin];
      return '<h3>' + (r.etat === 'ok' || r.etat === 'conflits' || r.etat === 'attente' ? titre : 'Pas encore terminé') + '</h3><p>' + (V.fin === 'envoye' ? 'Envoyé : ' + detail(n) + '.' : V.fin === 'reuni' ? 'Envoyé depuis cet ordinateur : ' + detail(n) + '. Ton compte contient maintenant ' + detail(V.la) + '.' : 'Téléchargé : ' + detail(V.la) + '.') + '</p>' +
        (rates ? '<p class="cpt-faute">' + pl(rates, 'élément') + ' en échec, le site réessaiera tout seul : ' + esc(r.rates[0].message) + '</p>' : r.message ? '<p class="cpt-faute">' + esc(r.message) + '</p>' : '') + laisses(r.laisses) + (r.conflits ? '<p>' + pl(r.conflits, 'carte') + ' à départager entre les deux versions.</p>' : '') +
        '<div class="mact">' + (r.conflits ? bouton('conflits', 'Choisir les versions', true) : V.fin === 'envoye' ? bouton('fermer-ok', 'Continuer', true) : bouton('recharger', 'Voir mes cartes', true, 'La page se recharge avec les cartes et les réglages reçus')) + '</div>';
    },
    compte: function () {
      var s = M.etat(), relie = M.relie(), p = V.place, h = '<h3>Mon compte</h3><p class="cpt-qui">' + esc(moi ? moi.email || '' : '') + '</p>';
      if (!relie) return h + '<p>Cet ordinateur n’est pas encore synchronisé.</p>' + messages() + '<div class="mact">' + bouton('deconnexion', 'Se déconnecter') + bouton('relire', 'Commencer', true) + '</div>';
      h += '<p class="cpt-etat ' + s.etat + '">' + ETATS[s.etat].p + ' ' + ETATS[s.etat].t + (s.etat === 'ok' && s.quand ? ' à ' + new Date(s.quand).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') + '</p>' + (s.message ? '<p class="cpt-faute">' + esc(s.message) + '</p>' : '');
      if (s.etat === 'erreur' && s.rates.length) h += '<ul class="cpt-petit">' + s.rates.slice(0, 5).map(function (r) { return '<li>' + esc(nomDe(r.k)) + ' : ' + esc(r.message) + '</li>'; }).join('') + '</ul>';
      if (p !== undefined && p !== null) h += '<div class="cpt-place' + (p > M.PLACE * 0.8 ? ' pleine' : '') + '"><span>Place utilisée : ' + mo(p) + ' sur 1 Go</span><div class="cpt-barre"><i style="width:' + Math.min(100, Math.max(1, 100 * p / M.PLACE)) + '%"></i></div></div>' + (p > M.PLACE * 0.8 ? '<p class="cpt-faute">Ton compte gratuit est presque plein. Supprime des cartes ou des images de la galerie dont tu n’as plus besoin : la place revient 30 jours après.</p>' : '');
      return h + laisses(s.laisses) + messages() + '<div class="cpt-actions">' + bouton('synchro', 'Synchroniser maintenant', true) + bouton('reverifier', 'Tout revérifier', false, 'Compare chaque carte, image et réglage de cet ordinateur avec le compte') + bouton('raw', 'Enregistrer tous les RAW', false, 'Copie de sécurité de toutes tes cartes dans un dossier') + bouton('deconnexion', 'Se déconnecter', false, 'Tes cartes restent sur cet ordinateur') + '</div>';
    },
    conflits: function () {
      var l = V.conflits || [], c = l[0]; if (!c) return '<h3>Tout est réglé</h3><div class="mact">' + bouton('fermer-ok', 'Continuer', true) + '</div>';
      function cote(titre, r, quand, vide, choix, texte) {
        return '<div class="cpt-version"><b>' + titre + '</b><small>' + (quand ? new Date(quand).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '') + '</small>' + (r && r.vignette ? '<img alt="' + titre + '" src="' + esc(r.vignette) + '">' : '<div class="cpt-absente">' + vide + '</div>') + bouton(choix, texte, true) + '</div>';
      }
      var r = c.ici || c.autre || {}, deux = c.ici && c.autre;
      return '<h3>Quelle version garder ?</h3><p>« ' + esc(r.titre || 'Carte sans titre') + ' » a été modifiée sur deux ordinateurs.' + (l.length > 1 ? ' Encore ' + (l.length - 1) + ' après celle-ci.' : '') + '</p>' + messages() + '<div class="cpt-versions">' +
        cote('Cet ordinateur', c.ici, c.quandIci, 'Supprimée ici', 'garde-ici', c.ici ? 'Garder celle-ci' : 'La supprimer partout') + cote('L’autre ordinateur', c.autre, c.quandAutre, c.supprimee ? 'Supprimée là-bas' : 'Aperçu indisponible', 'garde-autre', c.supprimee ? 'La supprimer partout' : 'Garder celle-ci') + '</div>' +
        '<div class="mact">' + bouton('fermer-ok', 'Plus tard') + (deux ? bouton('garde-deux', 'Garder les deux', false, 'La version de cet ordinateur devient une carte à part, au bout de la série') : '') + '</div>';
    }
  };
  function nomDe(k) { var p = window.TMSuivi.lireCle(k); return p.ls ? 'Réglage' : p.base === 'tm_mes_cartes' ? { cartes: 'Carte', images: 'Illustration', series: 'Série' }[p.magasin] : 'Image ou fiche'; }
  function rendre() {
    if (visible()) { var c = el('compte-corps'), f = document.activeElement && c.contains(document.activeElement) ? document.activeElement.name : null, saisi = {};
      c.querySelectorAll('input').forEach(function (i) { saisi[i.name] = i.value; }); c.innerHTML = VUES[vue]();
      if (c._vue === vue) c.querySelectorAll('input').forEach(function (i) { if (saisi[i.name]) i.value = saisi[i.name]; }); c._vue = vue;
      if (vue === 'avance') barre(); var a = f && c.querySelector('[name="' + f + '"]'); if (a) a.focus(); }
    section();
  }
  function barre() {
    var b = el('compte-corps') && el('compte-corps').querySelector('.cpt-barre'), t = el('cpt-ou'); if (vue !== 'avance' || !b || !t) return;
    var pc = avance.total ? Math.round(100 * avance.fait / avance.total) : 0; b.setAttribute('aria-valuenow', pc); b.firstChild.style.width = pc + '%';
    t.textContent = avance.total ? (avance.sens === 'recevoir' ? 'Téléchargé : ' : 'Envoyé : ') + avance.fait + ' sur ' + avance.total : 'Lecture…';
  }

  // ---------- Actions ----------
  function essai(p) { occupe = true; faute = info = ''; rendre(); return p.then(function (r) { occupe = false; rendre(); return r; }).catch(signaler); }
  function valider(f) {
    var a = f.getAttribute('data-f'), email = f.elements.email ? f.elements.email.value.trim() : '', mdp = f.elements.mdp ? f.elements.mdp.value : ''; V.email = email || V.email;
    essai(charger().then(function () {
      if (a === 'connexion') return sb.auth.signInWithPassword({ email: email, password: mdp }).then(verif);
      if (a === 'oubli') return sb.auth.resetPasswordForEmail(email, { redirectTo: retour() }).then(verif).then(function () { info = 'Si un compte existe avec cette adresse, le lien vient de partir. Regarde aussi dans les indésirables.'; });
      if (a === 'creer') return sb.auth.signUp({ email: email, password: mdp, options: { emailRedirectTo: retour() } }).then(verif).then(function (d) {
        if (d.session) return; info = 'Compte créé. Clique sur le lien reçu par e-mail, puis reviens ici. (Rien reçu ? Un compte existe peut-être déjà : essaie « Se connecter ».)';
      });
      return sb.auth.updateUser({ password: mdp }).then(verif).then(function () { var u = moi; moi = null; recup = false; vue = 'connexion'; change('SIGNED_IN', { user: u }); if (window.TMErgo && TMErgo.toast) TMErgo.toast('Mot de passe enregistré.'); });
    }));
  }
  function voirConflits() { return M.conflits().then(function (l) { V.conflits = l; montrer(l.length ? 'conflits' : 'compte'); }).catch(signaler); }
  function trancher(choix) { var c = V.conflits[0]; essai(M.resoudre(c.k, choix).then(M.conflits).then(function (l) { V.conflits = l; })); }
  function agir(a) {
    if (/^vers-/.test(a)) { vue = a.slice(5); faute = info = ''; rendre(); return; }
    switch (a) {
      case 'google':
        if (!/^https?:$/.test(location.protocol)) { faute = 'La connexion Google marche seulement sur le site en ligne.'; rendre(); return; }
        essai(enregistrer().then(charger).then(function () { return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: retour(), queryParams: { prompt: 'select_account' } } }); }).then(verif)); return;
      case 'raw': raw().catch(signaler); return;
      case 'envoyer': envoyer().catch(signaler); return;
      case 'reunir': reunir().catch(signaler); return;
      case 'relire': premiere().catch(signaler); return;
      case 'plus-tard': case 'fermer-ok': vue = 'compte'; el('compte-close').click(); return;
      case 'recharger': enregistrer().then(function () { location.reload(); }); return;
      case 'conflits': voirConflits(); return;
      case 'garde-ici': trancher('ici'); return;
      case 'garde-autre': trancher('autre'); return;
      case 'garde-deux': trancher('deux'); return;
      case 'synchro': essai(enregistrer().then(function () { return M.tour({ tout: true }); }).then(M.place).then(function (p) { V.place = p; })); return;
      case 'reverifier': enregistrer().then(function () { return lancer(M.reverifier, 'Vérification', 'reuni'); }).then(function () { if (vue === 'bilan') { info = 'Vérification finie.'; montrer('compte'); } }).catch(signaler); return;
      case 'deconnexion': essai(enregistrer().then(function () { return M.relie() ? M.tour({ tout: true }) : null; }).then(function () { return sb.auth.signOut({ scope: 'local' }); }).then(function () { info = 'Tu es déconnecté. Tes cartes restent sur cet ordinateur.'; })); return;
    }
  }

  // ---------- Bouton en haut à droite, section de Paramètres ----------
  var ETATS = { arret: { t: 'Connexion', p: PICTOS.personne }, ok: { t: 'Synchronisé', p: PICTOS.ok }, attente: { t: 'Synchronisation…', p: PICTOS.tourne }, encours: { t: 'Synchronisation…', p: PICTOS.tourne }, horsligne: { t: 'Hors ligne', p: PICTOS.coupe },
    conflits: { t: 'À régler', p: PICTOS.alerte }, erreur: { t: 'Non synchronisé', p: PICTOS.alerte }, session: { t: 'Se reconnecter', p: PICTOS.alerte }, plein: { t: 'Compte plein', p: PICTOS.alerte } };
  var _vus = 0;
  function maj() {
    var b = el('compte-btn'), s = M.etat(); if (!b) return;
    var e = !moi ? 'arret' : M.relie() ? s.etat : 'arret', x = ETATS[e], titre = !moi ? 'Se connecter pour retrouver ses cartes sur un autre ordinateur' : !M.relie() ? 'Mon compte' : s.message || (e === 'horsligne' ? 'Tes changements sont gardés ici et partiront au retour d’internet' : 'Mon compte');
    var h = x.p + '<span>' + (moi && e === 'arret' ? 'Mon compte' : x.t) + '</span>', cl = 'cpt-' + e; if (b._h !== h) { b.innerHTML = b._h = h; } if (b.className !== cl) b.className = cl; b.title = titre;
    if (s.conflits > _vus && window.TMErgo && TMErgo.toast) TMErgo.toast(s.conflits === 1 ? 'Une carte a été modifiée sur deux ordinateurs : clique sur « À régler ».' : s.conflits + ' cartes ont été modifiées sur deux ordinateurs : clique sur « À régler ».');
    _vus = s.conflits;
  }
  function section() {
    var d = el('compte-section'); if (!d) return;
    var h = '<div class="smod-section-title">Mon compte</div><div class="smod-row"><span class="smod-label">' + (moi ? '<b>' + esc(moi.email || 'Connecté') + '</b> : ' + (M.relie() ? ETATS[M.etat().etat].t.toLowerCase() : 'pas encore synchronisé') : 'Retrouve tes cartes, tes images et tes réglages sur tous tes ordinateurs.') + '</span><button type="button" class="btn btn-g" id="compte-ouvrir">' + (moi ? 'Ouvrir' : 'Connexion') + '</button></div>';
    if (d._h === h) return; d.innerHTML = d._h = h; el('compte-ouvrir').onclick = function () { closeSettings(); ouvrir(); };
  }
  document.addEventListener('tm-synchro-etat', function () { maj(); if (visible() && vue === 'compte') rendre(); else section(); });

  function init() {
    var r = el('settings-btn'), b = document.createElement('button'); b.type = 'button'; b.id = 'compte-btn'; b.onclick = ouvrir; r.parentNode.insertBefore(b, r.nextSibling);
    var host = el('stab-params'); if (host) { var d = document.createElement('div'); d.className = 'smod-section'; d.id = 'compte-section'; host.insertBefore(d, host.firstChild); }
    maj(); section();
    // Retour de Google ou d'un lien reçu par e-mail : l'adresse porte la réponse. Sinon, session gardée de la dernière fois.
    var h = location.hash, erreur = /[#&]error/.test(h) && new window.URLSearchParams(h.slice(1));
    if (erreur) {
      window.history.replaceState(null, '', location.pathname + location.search); vue = 'connexion';
      faute = erreur.get('error_code') === 'otp_expired' ? 'Ce lien a déjà servi ou il est trop vieux : demandes-en un nouveau.' : traduire({ code: erreur.get('error_code'), message: erreur.get('error_description') || erreur.get('error') });
      montrer('connexion'); return;
    }
    var garde = null; try { garde = localStorage.getItem(SESSION); } catch (e) { console.warn('[TM]', e); }
    if (/[#&]access_token=/.test(h) || garde) charger().catch(function (e) { console.warn('[TM] compte', e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TMCompte = { ouvrir: ouvrir, etat: function () { return { connecte: !!moi, vue: vue }; } };
})();
