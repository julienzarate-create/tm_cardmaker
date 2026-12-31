"use strict";
// ============================================================
// OUTILS COMMUNS — petites fonctions utilisées par tous les fichiers (une seule copie de chacune)
// ============================================================
function $(id) { return document.getElementById(id); }
// Texte rendu inoffensif avant d'être inséré dans du HTML.
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
// Mémoire du navigateur (localStorage) sans jamais planter : lsSet(k, null) efface ; renvoie false si l'écriture échoue (mémoire pleine).
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { if (v !== null && window.TMMemoire && /quota/i.test(e && e.name)) TMMemoire.echec(e); return false; } }
// Point 342 : un titre PROPOSÉ par l'IA ne commence pas par un article (« Moulin à carbone », pas « Le moulin à carbone »), sauf s'il est
// une référence ou une expression figée (« Les bronzés font du ski », « Le Caire »). Les titres déjà posés sur une carte n'y passent jamais.
// Point 545 : la couleur de la carte décide du genre de titre (titres, associations, avis, générateur).
var REGLE_COULEUR = 'COULEUR ET TITRE : une carte VERTE ou BLEUE reste en jeu ; son titre nomme quelque chose qui DURE : une entité, un métier, un lieu, une machine, une technologie (« Ferrailleur », « Fonderie orbitale »), jamais une action faite une seule fois (« Ferraille à vendre »). ' +
  'Une carte ROUGE (événement) se joue une fois : son titre nomme un événement ou une action ponctuelle (« Ferraille à vendre », « Pluie de comètes »).';
var REGLE_ARTICLE = 'ARTICLE : un titre ne commence PAS par un article (Le, La, Les, L’, Un, Une, Des) : « Moulin à carbone », « Dunes », « Orage », et non « Le moulin à carbone », « Les dunes », « L’orage ». ' +
  'Seule exception : le titre reprend tel quel le nom d’une œuvre ou d’un lieu, ou une expression figée, qui perdrait son sens sans son article (« Les bronzés font du ski », « Le Caire ») : alors "reference" = true. Dans tous les autres cas "reference" = false.';
// Point 623 (27 décembre) : propositions « iconiques » : références connues d'un joueur français, vrais noms permis. Une partie seulement
// des propositions : le reste garde le style sobre.
var REFERENCES_FR = 'RÉFÉRENCES : seulement ce qu’un joueur FRANÇAIS reconnaît tout de suite : marques françaises ou très présentes en France, films, séries, chansons, publicités et expressions connus en France, mèmes Internet, ' +
  'personnalités et figures historiques, grands projets scientifiques. Jamais une référence obscure, ni une marque ou une célébrité étrangère peu connue en France ; dans le doute, prends plus connu. ' +
  'La référence colle à ce que la carte FAIT (elle aide à deviner l’effet), elle n’est jamais plaquée. Une personne réelle est évoquée avec respect : ni insulte, ni accusation, ni fait inventé qui lui nuirait. ';
var TITRE_ICONIQUE = 'TITRE ICONIQUE À RÉFÉRENCE : un jeu de mots ou une référence connue, avec le VRAI nom de la marque, de l’œuvre ou de la personne si c’est plus fort (exemples du ton voulu, à ne pas recopier : « Dyson Atmos’Air », ' +
  '« Uber Eats Bio », « Projet Oppenheimer », « Concession Tesla », « Parasite Xénomorphe »). 1 à 4 mots, 22 caractères au plus si possible, espaces compris. ' + REFERENCES_FR;
// Point 697 (30 décembre 2026) : titres et dessins partent de la RÈGLE de la carte, jamais d'un thème voisin (ex. P25 « Quatrième objectif »).
var REGLE_D_ABORD = 'LA RÈGLE D’ABORD : avant toute idée, dis-toi en une phrase simple ce que la règle de la carte change pour le joueur (ce qu’elle permet, donne, retire ou interdit, et ce qu’elle a de particulier). ' +
  'Le titre et le dessin racontent CETTE règle, pas un thème voisin ni un simple mot de la carte. Exemple validé : une carte permet de réclamer un QUATRIÈME objectif alors que la partie n’en prévoit que trois ; bon dessin : un podium à trois marches et un quatrième qui fait la fête à côté ; mauvais dessin : une fusée ou un trophée, qui iraient à n’importe quelle carte. ' +
  'L’humour, le jeu de mots, la marque ou la référence sont permis seulement s’ils servent la règle, jamais gratuits. ';
// Point 728 (31 décembre 2026) : le texte d'ambiance ne répète JAMAIS la carte. Il remplace la règle « chaque texte nomme un élément concret » (147),
// qui poussait l'IA à redire le prérequis, le prix ou ce que la carte donne.
var REGLE_AMBIANCE = 'TEXTE D’AMBIANCE, RÈGLE ABSOLUE : il ne PARAPHRASE JAMAIS la carte. Interdit d’y redire, même en d’autres mots ou avec humour : le prérequis (« deux océans »), les M€, le prix ou le coût, ce que la carte donne, retire ou produit, ses nombres, ' +
  'ni le nom de ses ressources, badges et tuiles quand il ne fait que les énumérer. Le joueur lit déjà tout cela sur la carte. Le texte apporte AUTRE CHOSE : une voix, un témoin, une conséquence inattendue, un détail de la vie sur Mars, une réplique, un clin d’œil qui va avec le titre et la scène. ' +
  'Le lien avec la carte se sent, il ne se récite pas. Test avant de répondre : si une partie du texte redit une icône, un chiffre ou une phrase de la carte, réécris-le. ';
// Point 729 : univers du jeu par défaut. Point 727 : pas de style enfantin sans que l'auteur le demande.
var IMAGE_UNIVERS = 'UNIVERS : par défaut, l’image se passe dans l’univers de Terraforming Mars : colonisation et transformation de Mars, espace, bases et dômes, machines, corporations, science-fiction crédible ; un sujet terrestre (animal, métier, objet, ville) y est transposé (ex. du bétail = des vaches sous un dôme martien). ' +
  'Mars change au fil du jeu : désert rouge, premières mousses, lacs, forêts, villes ; varie donc le décor et la palette, jamais tout orange. SEULE EXCEPTION : une image POÉTIQUE (rêve, métaphore, sensation) peut quitter cet univers, ou une demande de l’auteur. N’écris pas le nom du jeu dans la description. ';
var STYLES_ADULTES = 'STYLE ADULTE : jamais de style enfantin, de jouet ni de jeu vidéo (briques, figurines, jouets en bois ou en plastique, peluches, pâte à modeler, chibi, mascotte, dessin d’enfant ou griffonnage, cubes, pixels, 3D ronde et brillante de jeu), sauf si l’auteur le demande ou l’a approuvé. ';
// Point 698 : images lisibles sur une petite carte imprimée. Une aide pour bien composer, avec des compositions variées, pas une recette.
var IMAGE_PETITE = 'PETITE CARTE IMPRIMÉE : l’image est vue en 6 cm de large et comprise d’un coup d’œil : une seule idée, un sujet assez grand, peu de détails, peu d’objets et de personnages. ' +
  'Le sujet se détache souvent nettement du fond (contraste, lumière, fond calme), mais VARIE la composition d’une image à l’autre : ce n’est pas une recette. ' +
  'Un mot ou une marque écrits dans l’image sont permis s’ils restent discrets, ou s’ils sont la blague elle-même (ex. le mème « This is fine ») ; donne alors le mot exact entre guillemets dans la description de la scène. Sinon, pas de texte. ';
// Point 720 (31 décembre 2026) : ce qui distingue les images que Julien met lui-même sur ses cartes : couleurs vives, une action claire qui raconte la règle,
// souvent un personnage drôle. Celles du site étaient statiques et ternes.
var IMAGE_QUI_RACONTE = 'IMAGE QUI RACONTE : quelque chose SE PASSE. Une seule action, à son moment le plus fort, que l’on comprend sans lire la carte (quelqu’un ou quelque chose FAIT ce que la règle dit), jamais un décor vide, un portrait figé ni une machine posée là. ' +
  'COULEURS VIVES et contrastées, lumière franche ; jamais terne, grisâtre ni tout orange. ';
// La même chose, en anglais, ajoutée à la demande de dessin des deux belles images.
var IMAGE_BELLE = { action: ' One single dynamic action caught at its peak, instantly readable at a glance even in small print. Vivid, saturated, contrasting colours, strong clear lighting, clean uncluttered background.',
  personnage: ' One original, expressive character (not based on any existing character) in a funny situation, clear body language and facial expression, grown-up illustration (not childish, not toy-like), instantly readable at a glance even in small print. Vivid, saturated, contrasting colours, strong clear lighting, clean uncluttered background.' };
// Images, plan A : le vrai nom part tel quel à OpenAI. S'il est refusé, drawOne (aide-ecriture.js) passe seul au plan B, sans aucun nom.
var IMAGE_VRAIS_NOMS = 'VRAIS NOMS : une marque, un produit, un logo, un lieu ou une personne RÉELS, cités par l’auteur ou par le titre, ou choisis par toi pour une idée à référence, gardent leur vrai nom, en français dans l’idée et en anglais ' +
  'dans la description de la scène (ex. « Elon Musk standing on a Tesla Cybertruck, SpaceX logo on the door »), sans les remplacer par « un dirigeant » ou « une marque » : si le générateur d’images refuse, le site relance seul une version sans nom. ' +
  'Une personne réelle est montrée avec respect, jamais ridiculisée ni dans une situation dégradante. ';
// Point 692 (29 décembre 2026) : plus de quota pour les images : au plus une idée à référence sur quatre, souvent aucune, et des références variées
// (les marques revenaient à chaque fois). nb = 1 : seulement si la référence s'impose.
function melangeImages(nb, mot) {
  var k = Math.max(1, Math.floor(nb / 4));
  return (nb > 1 ? 'RÉFÉRENCES, AVEC RETENUE : AU PLUS ' + k + ' des ' + nb + ' ' + mot + ' montre une référence connue, et SOUVENT AUCUNE : seulement si elle s’impose vraiment pour cet effet, jamais pour remplir un quota. ' +
    'VARIE le genre de référence : mème, scène de film ou de série évoquée, expression prise au pied de la lettre, personnalité, figure historique ou marque ; une marque n’est qu’un cas parmi les autres, jamais le choix par défaut. ' +
    'Les autres ' + mot + ' sont LIBRES : la meilleure scène pour cet effet, réaliste, poétique, drôle ou spectaculaire, sans marque ni célébrité. ' +
    'Si le titre de la carte fait déjà une référence, une image peut coller exactement à celle-là. '
    : 'Si le titre de la carte fait une référence connue, l’image colle exactement à elle ; sinon, une référence connue seulement si elle s’impose pour cet effet, ou bien une scène libre. ') + REFERENCES_FR;
}
function sansArticle(titre, reference) {
  var t = String(titre || '').trim(); if (reference) return t;
  var r = t.replace(/^(?:(?:les?|la|une?|des)\s+|l\s*['’]\s*)(?=\S)/i, '');
  return r === t || !r ? t : r.charAt(0).toLocaleUpperCase('fr') + r.slice(1);
}
// Points 713 et 724 (31 décembre 2026) : « Ton des textes d'ambiance » (Paramètres, « Ajouter une carte et l'optimiser »), relu à chaque demande.
// Absent = « Au hasard » : tons mélangés, selon la carte. Un ton choisi est imposé à TOUT texte d'ambiance proposé par une IA (Écriture, optimisation
// et préchargement, avis, générateur) ; seule une consigne écrite pour la carte y fait exception.
var TMTon = {
  LS: 'tm_ton_ambiance',
  // Menu principal, puis second menu sous « Humour » : [clé, nom affiché, explication].
  MENU: [
    ['', 'Au hasard', 'les tons sont mélangés, selon la carte.'],
    ['humour', 'Humour', 'des textes drôles ; le second menu précise quel humour.'],
    ['serieux', 'Sérieux', 'sobre, sans humour, comme beaucoup de cartes officielles.'],
    ['poetique', 'Poétique', 'des images et des sensations, un peu de rêve.'],
    ['epique', 'Épique', 'la grandeur de la conquête de Mars, l’exploit, la légende.']
  ],
  HUMOURS: [
    ['humour', 'Tous les humours', 'les humours sont mélangés, sans toujours revenir au même.'],
    ['economique', 'Économique', 'l’argent, les coûts, les budgets, la rentabilité.'],
    ['decale', 'Décalé', 'l’absurde, le quotidien au milieu de la conquête spatiale.'],
    ['cynique', 'Cynique et corporatiste', 'la langue de bois et la mauvaise foi des corporations.']
  ],
  // [clé, étiquette d'une proposition, consigne pour l'IA]. Les clés economique, decale, cynique, serieux datent du point 713 : elles restent lues.
  TONS: [
    ['economique', 'humour économique', 'l’argent, les coûts, les budgets, les factures, les subventions, la rentabilité absurde'],
    ['decale', 'humour décalé', 'l’absurde pince-sans-rire, un détail du quotidien au milieu de la conquête spatiale, un point de vue inattendu'],
    ['cynique', 'humour cynique', 'la voix d’une corporation sans scrupule : langue de bois, communiqué officiel, mauvaise foi, profit avant tout'],
    ['serieux', 'sérieux', 'sobre, évocateur, scientifique, sans aucune blague ni ironie'],
    ['poetique', 'poétique', 'une image ou une sensation, de la douceur ou de la mélancolie, un rythme soigné, sans blague'],
    ['epique', 'épique', 'le souffle de la conquête, l’exploit, la légende qu’on racontera plus tard, sans blague']
  ],
  lire: function () { var v = lsGet(TMTon.LS); return v === 'humour' || TMTon.TONS.some(function (c) { return c[0] === v; }) ? v : ''; },
  // Choix du menu principal pour la valeur gardée (un humour précis = « Humour »).
  categorie: function () { var v = TMTon.lire(); return TMTon.HUMOURS.some(function (h) { return h[0] === v; }) ? 'humour' : v; },
  nom: function () {
    var v = TMTon.lire(), c = TMTon.categorie(), n = function (l, k) { return l.filter(function (x) { return x[0] === k; })[0][1]; };
    return n(TMTon.MENU, c) + (c === 'humour' ? ' (' + n(TMTon.HUMOURS, v).toLowerCase() + ')' : '');
  },
  choisir: function (v) { lsSet(TMTon.LS, v || null); },
  // nb : nombre de textes demandés d'un coup.
  consigne: function (nb) {
    var v = TMTon.lire(), c = TMTon.TONS.filter(function (x) { return x[0] === v; })[0];
    function dit(x) { return x[1] + ' (' + x[2] + ')'; }
    var tete = 'TON IMPOSÉ PAR L’AUTEUR : ' + (nb > 1 ? 'CHAQUE texte d’ambiance que tu écris est' : 'le texte d’ambiance que tu écris est') + ' dans ce ton et aucun autre : ';
    var fin = '. Ce ton passe avant toute autre règle de style ; seule une idée ou une consigne de l’auteur écrite pour cette carte peut en demander un autre.';
    if (v === 'humour') return tete + 'humour. ' + (nb > 1 ? 'VARIE l’humour d’un texte à l’autre' : 'Choisis l’humour qui va le mieux à cette carte') + ' : ' + TMTon.TONS.slice(0, 3).map(dit).join(' ; ') + ', ou tout autre humour qui colle à la carte' + fin + TMTon.sien(nb);
    if (v) return tete + dit(c) + fin + (TMTon.categorie() === 'humour' ? TMTon.sien(nb) : '');
    return 'TON DES TEXTES D’AMBIANCE : choisis selon la carte parmi : ' + TMTon.TONS.map(dit).join(' ; ') + '.' + (nb > 1 ? ' MÉLANGE ces tons d’un texte à l’autre.' : ' Prends celui qui va le mieux à cette carte.') + TMTon.sien(nb);
  },
  // ---------- Point 722 : l'humour de l'auteur, sans enfermer ----------
  // Textes d'ambiance écrits à la main sur des cartes validées (rangés par js/journal-apprentissage.js, restent dans ce navigateur). Au plus 3 textes sur 10
  // s'en inspirent, jamais recopiés ; les autres sont libres. Rien pour un ton sans humour, ni pour un texte demandé tout seul.
  LS_SIENS: 'tm_ambiances_main', SIENS_MAX: 150, _tour: null,
  siens: function () { try { var l = JSON.parse(lsGet(TMTon.LS_SIENS) || '[]'); return Array.isArray(l) ? l.filter(function (t) { return typeof t === 'string' && t; }) : []; } catch (e) { return []; } },
  retenir: function (textes) {
    var l = TMTon.siens();
    [].concat(textes || []).forEach(function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length < 8 || t.length > 220) return; l = l.filter(function (x) { return x !== t; }); l.push(t); });
    lsSet(TMTon.LS_SIENS, JSON.stringify(l.slice(-TMTon.SIENS_MAX)));
  },
  sien: function (nb) {
    var k = Math.floor((nb || 1) * 0.3), l = TMTon.siens(), n = Math.min(6, l.length), ex = []; if (!k || l.length < 3) return '';
    // Exemples différents à chaque demande : un pas premier avec la liste parcourt tout avant de revenir.
    if (TMTon._tour === null) TMTon._tour = Math.floor(Date.now() / 60000) % 1000;
    var t = TMTon._tour++; for (var i = 0; i < n; i++) ex.push(l[(t * n + i) % l.length]);
    return ' HUMOUR DE L’AUTEUR, AVEC RETENUE : voici des textes qu’il a écrits lui-même : ' + ex.map(function (x) { return '« ' + x + ' »'; }).join(' ; ') + '. AU PLUS ' + k + ' des ' + nb + ' textes s’inspire' + (k > 1 ? 'nt' : '') + ' de leur ESPRIT (l’angle, le rythme, la chute), sans jamais recopier ni ces phrases, ni leurs mots, ni leur construction. ' +
      'Les ' + (nb - k) + ' autres sont LIBRES et ne leur ressemblent pas : d’autres idées, d’autres constructions, d’autres sortes d’humour ; ne reviens pas toujours à la même blague.';
  }
};
TMTon.NOMS = TMTon.TONS.map(function (c) { return c[1]; });
// Textes par défaut connus pour un rôle (« description », « flavor », « card_name », « effect_action »), en français et en anglais.
function knownTexts(key) {
  var out = [];
  if (I18N.fr["default_" + key]) out.push(I18N.fr["default_" + key]);
  if (typeof DEFAULT_CARD_TEXTS !== "undefined" && DEFAULT_CARD_TEXTS[key]) out = out.concat(DEFAULT_CARD_TEXTS[key]);
  return out;
}

// ---------- Appel à Claude (API Anthropic), le même pour l'import, l'équilibrage, le générateur et l'aide à l'écriture ----------
var TMClaude = {
  URL: 'https://api.anthropic.com/v1/messages',
  VERSION: '2026-10-21',
  // o = { key, model, maxTokens, effort, system : function () → texte de la consigne, schema : function () → schéma JSON de la réponse,
  //       content : function (avecSchema) → contenu du message, signal (facultatif, pour annuler) }
  // Demande d'abord une réponse au format imposé (schéma) ; si l'API refuse ce format, redemande le JSON dans le texte.
  // Renvoie une promesse de { res, data }.
  appeler: function (o) {
    function envoyer(avecSchema) {
      var body = {
        model: o.model,
        max_tokens: o.maxTokens,
        output_config: { effort: o.effort },
        system: [{ type: 'text', text: o.system(), cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: o.content(avecSchema) }]
      };
      if (avecSchema) body.output_config.format = { type: 'json_schema', schema: o.schema() };
      return fetch(TMClaude.URL, {
        method: 'POST', signal: o.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': o.key, 'anthropic-version': TMClaude.VERSION, 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(body)
      }).then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; }); });
    }
    return envoyer(true).then(function (r) {
      if (!r.res.ok && r.res.status === 400 && /output_config|format|schema/i.test(JSON.stringify(r.data))) return envoyer(false);
      // Format imposé non tenu : réponse inutilisable. Redemandée une fois ; les deux appels sont comptés dans le prix.
      if (r.res.ok && r.data.stop_reason === 'schema_enforcement_failed') return envoyer(true).then(function (r2) {
        var u = r.data.usage || {}, v = r2.data.usage || (r2.data.usage = {});
        ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'].forEach(function (k) { v[k] = (v[k] || 0) + (u[k] || 0); });
        if (r2.data.stop_reason === 'schema_enforcement_failed') r2.data.content = [];   // jamais lue : l'appelant dit « réponse illisible »
        return r2;
      });
      return r;
    });
  }
};

// ---------- Point 299 : messages d'erreur des API (OpenAI et Claude) ----------
// Une phrase claire en français, puis le message exact d'origine et le code, pour pouvoir chercher la cause.
// Un 429 n'a pas toujours la même cause : plus de crédit / plafond de dépense (inutile de réessayer) ou trop de demandes
// en peu de temps (réessayer dans une minute). TMErreurApi.lire(fournisseur, status, données) → { texte, plafond, trop, code }.
// TMErreurApi.erreur(...) → objet Error prêt à lancer (status, plafond, trop, stopSerie gardés dessus).
var TMErreurApi = {
  lire: function (fournisseur, status, d) {
    var oai = fournisseur === 'openai', nom = oai ? 'OpenAI' : 'Claude (Anthropic)';
    var er = (d && d.error) || {}, brut = String(er.message || (typeof d === 'string' ? d : '') || '').trim();
    var code = [status, er.code || er.type || ''].filter(Boolean).join(' ');
    var tout = JSON.stringify(d || {}), plafond = false, trop = false, fr;
    if (/insufficient_quota|billing_hard_limit|billing|exceeded your current quota|credit balance|spend(ing)? limit|hard limit/i.test(tout)) {
      plafond = true;
      fr = oai ? 'Plus de crédit sur ta clé OpenAI, ou plafond de dépense atteint : recharge ton compte ou relève ta limite sur le site d’OpenAI.'
        : 'Plus de crédit sur ta clé Claude, ou plafond de dépense atteint : recharge ton compte sur le site d’Anthropic.';
    } else if (status === 429) {
      trop = true;
      fr = 'Trop de demandes envoyées à ' + nom + ' en peu de temps : réessaie dans une minute.';
    } else if (status === 401) fr = 'Clé ' + (oai ? 'OpenAI' : 'Claude') + ' refusée : vérifie-la dans ⚙️ Paramètres → Clés API.';
    else if (status === 403) fr = 'Accès refusé par ' + nom + ' : droits de la clé ou du compte insuffisants.';
    else if (status === 529 || status === 503 || status === 502) fr = nom + ' est surchargé : réessaie dans un instant.';
    else if (status >= 500) fr = nom + ' a eu un problème de son côté : réessaie dans un instant.';
    else fr = nom + ' a refusé la demande.';
    var texte = fr + (brut ? ' Message d’origine : « ' + brut + ' »' : '') + ' (code ' + (code || '?') + ').';
    return { texte: texte, phrase: fr, brut: brut, plafond: plafond, trop: trop, code: code };
  },
  erreur: function (fournisseur, status, d) {
    var x = TMErreurApi.lire(fournisseur, status, d), e = new Error(x.texte);
    e.status = status; e.plafond = x.plafond; e.trop = x.trop; e.code = x.code; e.brut = x.brut;
    if (x.plafond) e.stopSerie = true;
    return e;
  }
};

// ---------- Dépenses d'API (session 5, points 162 et 164) ----------
// Chaque appel payant (Claude ou OpenAI) est noté ici avec son coût ESTIMÉ (jetons utilisés × prix connus, ou prix d'une image).
// Le montant réel facturé reste celui des sites d'Anthropic et d'OpenAI. Gardé dans ce navigateur.
var TMCost = {
  LS: 'tm_depenses_api', MAX: 400,
  NOMS: { import: 'Import d’une carte', equilibrage: 'Avis Claude (équilibrage)', avis_chatgpt: 'Avis ChatGPT (OpenAI)', generateur: 'Générateur de cartes', titres: 'Titres', ambiance: 'Textes d’ambiance',
    verification: 'Vérification titre / texte', idees: 'Idées d’illustrations', serie: 'Analyse de série (pistes de Claude)', images: 'Illustrations (OpenAI)', clarte: 'Clarté du texte', composition: 'Avis sur la composition', associations: 'Propositions titre + ambiance + illustration', icones: 'Icônes proposées', classement: 'Classement des propositions (Claude)', cadrage: 'Centrage du sujet d’une illustration', autre: 'Autre' },
  // Jetons d'un clic (entrée, sortie), utilisés tant qu'il n'y a pas d'appel noté pour ce bouton ; le prix suit le modèle du moment (point 490).
  JETONS: { import: [11000, 1800], equilibrage: [10000, 1250], avis_chatgpt: [6500, 1350], generateur: [9000, 3200], titres: [3700, 1150], ambiance: [2500, 500], verification: [2500, 500], idees: [2500, 500], serie: [6000, 1800],
    clarte: [5000, 1500], icones: [3500, 700], associations: [4500, 1200], classement: [2500, 300], cadrage: [1200, 300], autre: [5000, 1500] },
  // Point 714 : prix qui dépend du nombre de propositions demandées ; les jetons ci-dessus et un prix sans nombre valent pour celui-ci.
  PAR_NOMBRE: { titres: 10, ambiance: 10 },
  DEFAUT: { images: 0.006 },
  // Qui répond pour chaque genre de dépense ; « clarté » et « icônes » dépendent de l'avis d'où part la demande.
  CHATGPT: { avis_chatgpt: 1, associations: 1 },
  // Avant le point 492, un avis était bien plus long : ces anciennes dépenses ne servent plus d'estimation.
  AVIS: { equilibrage: 1, avis_chatgpt: 1, clarte: 1, associations: 1 },
  liste: function () { try { var l = JSON.parse(localStorage.getItem(TMCost.LS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
  // info : { m: modèle, j: [entrée, sortie, écrits en cache, lus en cache], p: nombre de propositions demandées }, notés par TMCost.appel.
  noter: function (genre, usd, n, info) {
    if (!(usd >= 0)) return;
    var e = { t: Date.now(), k: TMCost.NOMS[genre] ? genre : 'autre', usd: usd, n: n || 1 }; if (info) { e.m = info.m; e.j = info.j; if (info.p) e.p = info.p; }
    var l = TMCost.liste(); l.unshift(e);
    try { localStorage.setItem(TMCost.LS, JSON.stringify(l.slice(0, TMCost.MAX))); } catch (e2) { console.warn("[TM]", e2); }
    try { document.dispatchEvent(new CustomEvent('tm-depense')); } catch (e3) { console.warn("[TM]", e3); }
  },
  // Note un appel à Claude ou à ChatGPT avec son modèle ; rend son prix en $. usage : tel que renvoyé par l'API.
  appel: function (genre, modele, usage, nb) {
    var j = TMNiveaux.jetons(usage), usd = TMNiveaux.prix(modele, j);
    TMCost.noter(genre, usd, 1, { m: modele, j: j, p: nb }); return usd;
  },
  vider: function () { try { localStorage.removeItem(TMCost.LS); } catch (e) { console.warn("[TM]", e); } },
  // Prix attendu d'un clic avec CE modèle (point 490) : les 10 derniers appels faits avec lui ; sinon les jetons des appels d'un autre modèle de
  // la même IA, au tarif de celui-ci ; sinon les anciennes dépenses (sans modèle noté) ramenées à son tarif ; sinon l'estimation de départ.
  // Titres et textes d'ambiance : seulement les demandes du même nombre de propositions (une dépense sans nombre date des demandes de 4).
  prixPour: function (genre, modele, nb) {
    var base = TMCost.PAR_NOMBRE[genre]; nb = nb || base;
    var M = TMNiveaux.MODELES, l = TMCost.liste().filter(function (e) { return e.k === genre && (!base || e.p === nb); }), m = M[modele];
    var notes = l.filter(function (e) { return e.j && M[e.m] && M[e.m].f === m.f; }), exacts = notes.filter(function (e) { return e.m === modele; });
    function moy(x, f) { x = x.slice(0, 10); return x.reduce(function (s, e) { return s + f(e) / (e.n || 1); }, 0) / x.length; }
    if (notes.length) return moy(exacts.length ? exacts : notes, function (e) { return TMNiveaux.prix(modele, e.j); });
    var vieux = l.filter(function (e) { return !e.m; });
    if (vieux.length && !TMCost.AVIS[genre] && m.f === 'claude') return moy(vieux, function (e) { return e.usd; }) * m.sortie / M['claude-opus-5-6'].sortie;
    var j = TMCost.JETONS[genre] || TMCost.JETONS.autre;
    return TMNiveaux.prix(modele, base ? [j[0], j[1] * (0.15 + 0.85 * nb / base)] : j);
  },
  // Prix d'un clic sur ce bouton, avec le niveau de modèle choisi. qui : 'gpt' pour une demande à ChatGPT (d'office selon le genre).
  moyenne: function (genre, qui, nb) {
    if (genre === 'images') { var l = TMCost.liste().filter(function (e) { return e.k === genre; }).slice(0, 10); return l.length ? l.reduce(function (s, e) { return s + e.usd / (e.n || 1); }, 0) / l.length : TMCost.DEFAUT.images; }
    return TMCost.prixPour(genre, TMNiveaux.modele(qui || (TMCost.CHATGPT[genre] ? 'chatgpt' : 'claude'), genre), nb);
  },
  // Point 36 (habillage 3) : prix affichés en EUROS. Les montants restent notés en dollars (prix des API) et sont convertis
  // à l'affichage avec un taux fixe approximatif (le même que pour les vignettes de l'Atelier).
  EUR: 0.9,
  format: function (usd) { var v = (Number(usd) || 0) * TMCost.EUR; return (v < 0.1 ? v.toFixed(3) : v.toFixed(2)).replace('.', ',') + ' €'; },
  // Prix composés (« Optimiser », « 4 illustrations »…) : TMCost.CALCULS.nom = fonction. Un prix affiché retient comment il se calcule,
  // pour être refait sur place quand le niveau de modèle change (point 490).
  CALCULS: {},
  valeur: function (genre, n, prix, qui) {
    var u = Array.isArray(prix) ? TMCost.CALCULS[prix[0]].apply(null, prix.slice(1)) : prix != null ? prix : TMCost.moyenne(genre, qui);
    return '≈ ' + TMCost.format(u * (n || 1));
  },
  // Petit texte « ≈ 0,05 € » en bas à droite d'un bouton payant. n = nombre d'unités (ex. 4 images). prix : nombre, ou [nom du calcul, valeurs…].
  indice: function (genre, n, prix, qui) {
    var d = typeof prix === 'number' ? '' : ' data-prix="' + esc(JSON.stringify([genre, n || 1, prix || null, qui || null])) + '"';
    return '<span class="tm-cout"' + d + ' title="Estimation du coût de ce clic (ta clé API). Détail dans ⚙️ Paramètres → Dépenses d’API.">' + TMCost.valeur(genre, n, prix, qui) + '</span>';
  },
  // Tous les prix affichés, refaits tout de suite.
  rafraichir: function () {
    if (TMCost.majBoutons) TMCost.majBoutons();
    document.querySelectorAll('.tm-cout[data-prix]').forEach(function (e) { try { var t = TMCost.valeur.apply(null, JSON.parse(e.getAttribute('data-prix'))); if (e.textContent !== t) e.textContent = t; } catch (x) { console.warn("[TM]", x); } });
  }
};
// Point 69 (14 décembre) : texte affiché en MAJUSCULES (É, È, À compris) sans toucher au texte saisi.
// Point 146 : le titre d'une carte (projet, Prélude, corporation) est TOUJOURS affiché en majuscules, accents gardés
// (é → É), même tapé en minuscules ; le champ de saisie garde le texte tapé.
// Point 312 : filtre « luminosité / contraste » d'une image ({ l, c } de -100 à +100 ; 0 = inchangé). "" = rien à faire.
function lumFiltre(r) {
  if (!r || typeof r !== "object") return "";
  var l = Math.max(-100, Math.min(100, Number(r.l) || 0)), c = Math.max(-100, Math.min(100, Number(r.c) || 0));
  var s = Math.max(-100, Math.min(100, Number(r.s) || 0));   // point 695 : saturation des couleurs (champ facultatif _lum.s ; -100 = noir et blanc)
  return [l || c ? "brightness(" + Math.round(100 + l) + "%) contrast(" + Math.round(100 + c) + "%)" : "", s ? "saturate(" + Math.round(100 + s) + "%)" : ""].filter(Boolean).join(" ");
}
// Réglages d'une image tels qu'ils sont rangés dans la carte : { l, c }, v (vignettage) et s (saturation) seulement s'ils servent ; null = rien.
function lumPropre(r) {
  if (!r || typeof r !== "object" || !(r.l || r.c || r.v || r.s)) return null;
  var o = { l: r.l || 0, c: r.c || 0 }; if (r.v) o.v = r.v; if (r.s) o.s = r.s; return o;
}
// Point 160 (habillage 10) : vignettage d'une illustration (champ facultatif _lum.v, 0 à 100 ; 0 ou absent = rien).
// Sombre sur les bords, clair au centre : ellipse qui SUIT l'image (centrée sur elle, à ses proportions), dessinée par-dessus
// l'image seulement (l'image d'origine reste intacte). Même dessin sur la carte, à l'export et dans l'Atelier.
// Point 159 (habillage 10) : numéro qui ne revient jamais deux fois dans ce navigateur (compteur gardé), pour relier une
// image de la carte à l'Atelier d'images (_atlId). Reproductible dans les essais (pas de hasard ni d'horloge).
function idSuite(prefixe) {
  var n = (Number(lsGet("tm_id_suite")) || 0) + 1;
  lsSet("tm_id_suite", String(n));
  return (prefixe || "") + n;
}
function vignetteForce(r) { var v = r && typeof r === "object" ? Number(r.v) || 0 : 0; return Math.max(0, Math.min(100, v)); }
function vignetteDessin(ctx, x, y, w, h, r) {
  var v = vignetteForce(r); if (!v || !(w > 0) || !(h > 0)) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(w / 2, h / 2);
  var g = ctx.createRadialGradient(0, 0, 0.25, 0, 0, Math.SQRT2);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.45, "rgba(0,0,0," + (v / 100 * 0.18).toFixed(3) + ")");
  g.addColorStop(1, "rgba(0,0,0," + (v / 100 * 0.92).toFixed(3) + ")");
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function capsText(layer, s) {
  s = String(s == null ? "" : s);
  var up = layer && (layer.caps || (window.TMErgo && TMErgo.isTitle && TMErgo.isTitle(layer)));
  if (up) s = s.toLocaleUpperCase("fr-FR");
  return up && layer.font !== "Prototype" && window.TMPolices ? TMPolices.lisible(layer.font, s) : s;   // point 502 : lettres accentuées absentes de la police
}
// Remplit les emplacements « ≈ prix » posés dans la page (boutons fixes du HTML).
TMCost.majBoutons = function () {
  document.querySelectorAll('.tm-cout-slot[data-cout]').forEach(function (el) { el.innerHTML = TMCost.indice(el.getAttribute('data-cout')); });
};
document.addEventListener('tm-depense', TMCost.majBoutons);
// Point 9 (habillage, 19 décembre) : tout bouton qui fait payer (IA : jetons, argent) prend les couleurs de la ressource
// « Data » (classe tm-paye, css/habillage.css). Repéré tout seul : un bouton qui contient un prix « ≈ … € » (tm-cout).
// Le prix approximatif est aussi rappelé au survol. Affichage seulement.
TMCost.marquerPayants = function (root) {
  (root || document).querySelectorAll('.tm-cout, .tm-cout-slot').forEach(function (el) {
    var b = el.closest('button, label.btn, a.btn'); if (!b) return;
    if (!b.classList.contains('tm-paye')) b.classList.add('tm-paye');
    var p = (el.textContent || '').trim(); if (!p) return;
    var t = b.getAttribute('title') || '', lg = 'Coût estimé de ce clic : ' + p + ' (ta clé API).';
    if (t.indexOf(lg) < 0) b.setAttribute('title', (t.replace(/\n?Coût estimé de ce clic : [^\n]*$/, '') + (t ? '\n' : '') + lg).trim());
  });
};
(function () {
  var prevu = false;
  // Point 36 (habillage 3) : marqué tout de suite (l'observateur regroupe déjà les changements) : le prix est placé dans le coin
  // du bouton dès son affichage, sans image intermédiaire où il serait à côté du nom.
  function plus_tard() { if (prevu) return; prevu = true; try { TMCost.marquerPayants(); } catch (e) { console.warn("[TM]", e); } prevu = false; }
  function brancher() { if (!document.body || !window.MutationObserver) return; new MutationObserver(plus_tard).observe(document.body, { childList: true, subtree: true }); plus_tard(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', TMCost.majBoutons); else TMCost.majBoutons();

// ---------- Fenêtres du site à la place des fenêtres grises du navigateur (alert, confirm, prompt) ----------
// TMDialogue.alerte(texte) ; TMDialogue.confirmer(texte, { oui, non }) → promesse de true / false ;
// TMDialogue.demander(texte, valeurParDefaut) → promesse du texte tapé (null si Annuler).
var TMDialogue = (function () {
  var _dlgN = 0;
  function fenetre(titre, texte, champ, boutons) {
    return new Promise(function (ok) {
      var o = document.createElement('div'); o.className = 'overlay tm-dialogue';
      var h = '<div class="modal" style="width:min(480px,94vw)"><h3>' + esc(titre) + '</h3><p style="white-space:pre-line">' + esc(texte) + '</p>' +
        (champ ? '<input type="text" class="tm-dlg-champ" autocomplete="off" spellcheck="false">' : '') + '<div class="mact">';
      // Point 82 (habillage 6) : bouton payant = prix « ≈ … € » en bas à droite du bouton (orange : tm-paye). Point 89 : bouton
      // qui supprime = rouge (tm-danger).
      boutons.forEach(function (b, i) {
        var prix = b.prix != null && window.TMCost ? TMCost.indice('autre', 1, b.prix) : '';
        // Point 156 (habillage 9) : « Supprimer » = rouge plat, même forme et même taille que « Annuler » (comme « Supprimer (0) » de Mes cartes).
        h += '<button type="button" class="btn ' + (b.principal && !b.danger ? 'btn-p' : 'btn-g') + (b.danger ? ' tm-danger' : '') + (prix ? ' tm-paye' : '') + '" data-i="' + i + '">' + esc(b.texte) + prix + '</button>';
      });
      o.innerHTML = h + '</div></div>';
      var fini = false;
      function fin(v) { if (fini) return; fini = true; o.remove(); ok(v); }
      // Fermeture par la croix, le fond ou Échap (js/interface/fenetres.js) = dernier bouton (Annuler).
      var dernier = boutons[boutons.length - 1];
      var fermer = document.createElement('button'); fermer.type = 'button'; fermer.id = 'tm-dlg-' + (++_dlgN) + '-close'; fermer.style.display = 'none';
      fermer.onclick = function () { fin(dernier.valeur === 'champ' ? null : dernier.valeur); };
      o.querySelector('.mact').appendChild(fermer);
      o.querySelectorAll('[data-i]').forEach(function (b) {
        b.onclick = function () { var x = boutons[+b.getAttribute('data-i')]; fin(x.valeur === 'champ' ? o.querySelector('.tm-dlg-champ').value : x.valeur); };
      });
      document.body.appendChild(o);
      var c = o.querySelector('.tm-dlg-champ');
      if (c) { c.value = champ.valeur || ''; c.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') fin(c.value); if (e.key === 'Escape') fin(null); }); setTimeout(function () { c.focus(); c.select(); }, 30); }
      else { var p = o.querySelector('.btn-p'); if (p) setTimeout(function () { p.focus(); }, 30); }
    });
  }
  return {
    alerte: function (texte, titre) { return fenetre(titre || 'Information', texte, null, [{ texte: 'OK', principal: true, valeur: true }]); },
    // o.prix (en $, converti en €) : bouton payant ; o.danger : bouton rouge. Un bouton « Supprimer… », « Effacer… »,
    // « Oublier… » ou « Retirer… » est rouge tout seul (point 89).
    confirmer: function (texte, o) {
      o = o || {};
      var oui = o.oui || 'Continuer', danger = o.danger || /^(Supprimer|Effacer|Oublier|Retirer|Vider)\b/i.test(oui);
      return fenetre(o.titre || 'Confirmation', texte, null, [{ texte: oui, principal: true, valeur: true, prix: o.prix, danger: danger }, { texte: o.non || 'Annuler', valeur: false }]);
    },
    // Point 115 (habillage 7) : choix entre plusieurs boutons → promesse de la valeur du bouton (null si Annuler / fermé).
    choisir: function (texte, choix, titre) {
      var b = (choix || []).map(function (c, i) { return { texte: c.texte, valeur: c.valeur, principal: i === 0 }; });
      b.push({ texte: 'Annuler', valeur: null });
      return fenetre(titre || 'Choisir', texte, null, b);
    },
    demander: function (texte, valeur, titre) { return fenetre(titre || 'À remplir', texte, { valeur: valeur }, [{ texte: 'Valider', principal: true, valeur: 'champ' }, { texte: 'Annuler', valeur: null }]); }
  };
})();
