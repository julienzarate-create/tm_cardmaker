// Point 156 (14 décembre) : série et numéro de la carte, nom des fichiers exportés, dossiers d'arrivée automatiques.
//  - Deux champs « Série » et « Numéro » dans la rubrique Fichier de la barre de gauche, gardés avec la carte
//    (dans la sauvegarde automatique et dans le fichier RAW, en tête : { _jz:1, v, serie, num }).
//  - La petite case en haut à droite de la zone de texte grise affiche le numéro : le numéro seul : série d'UNE lettre → « 07 »,
//    série en MOT (ou vide) → « 001 ». Gris foncé #353535, police Prototype.
//    Point 709 (30 décembre 2026) : une lettre tapée devant le numéro (« X71 », cartes promo) s'affiche dans la case, pour cette carte
//    seulement : champ facultatif numLettre de la tête ; num reste un nombre (tri, anciens RAW). Les noms de fichiers ne changent pas.
//  - Nom des fichiers (audit D2) : CARTE_ (image) ou RAW_ (projet) + série et numéro + _ + titre en CamelCase sans accents
//    (CARTE_B07_VapeurDeSousCroute, RAW_B07_VapeurDeSousCroute). Anciens noms (CardB07_…) toujours lus.
//  - Numéro suivant proposé tout seul pour une nouvelle carte (+1), seulement si un fichier (RAW ou image) a été
//    enregistré pour la carte en cours. Un RAW rouvert garde son numéro (ou le lit dans le nom du fichier) et ne
//    touche pas au compteur.
//  - Option ⚙️ « Dossiers d'arrivée automatiques » (désactivée par défaut, Chrome / Edge) : bouton « Enregistrer les deux ».
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { console.warn("[TM]", e); } }
  function toast(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); }

  // ---------- Compteurs (mémoire du navigateur) ----------
  // { serie : dernière série choisie, prochain : { "B": 8, "Souscroute": 3 } = numéro proposé à la prochaine nouvelle carte }
  var LS = 'tm_numerotation';
  function lireCompteurs() {
    var o = null; try { o = JSON.parse(lsGet(LS) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') o = {};
    if (typeof o.serie !== 'string') o.serie = '';
    if (!o.prochain || typeof o.prochain !== 'object') o.prochain = {};
    // Point 688 : la série choisie est celle de l'onglet ; les numéros suivants, relus à chaque fois, sont communs à tous.
    var ici = null; try { ici = JSON.parse(TMOnglets.lire(LS) || 'null'); } catch (e) { ici = null; }
    if (ici && typeof ici.serie === 'string') { o.serie = ici.serie; if (ici.horsSerie) o.horsSerie = true; else delete o.horsSerie; }
    return o;
  }
  function ecrireCompteurs(o) { lsSet(LS, JSON.stringify(o)); TMOnglets.noter(LS, JSON.stringify({ serie: o.serie, horsSerie: !!o.horsSerie })); }

  // ---------- Carte en cours ----------
  // auto = numéro proposé tout seul (jamais enregistré, jamais tapé à la main, pas lu dans un fichier).
  // Point 813 (2 janvier 2027) : rectifiee = bouton « Carte rectifiée » allumé pour cette carte (mention grise à gauche de la case).
  var carte = { serie: '', num: null, lettre: '', auto: false, enregistre: false, rectifiee: false };

  function nettoieSerie(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20); }
  function lettre(s) { return /^[A-Za-z]$/.test(s); }
  function numTexte(serie, num) {
    if (num === null || num === undefined || !isFinite(num)) return '';
    var n = String(Math.max(0, Math.round(num)));
    var w = lettre(serie) ? 2 : 3;
    while (n.length < w) n = '0' + n;
    return n;
  }
  // Point 709 : « X71 » → X ; « 71 », « AB71 » → rien (une seule lettre).
  function lettreDe(v) { var m = /^\s*([A-Za-z])[\s_-]*\d/.exec(String(v == null ? '' : v)); return m ? m[1].toUpperCase() : ''; }
  function lettreTete(v) { return typeof v === 'string' && lettre(v) ? v.toUpperCase() : ''; }
  function avecLettre(l, num) { return l + numTexte(l, num); }
  // Numéro montré dans la bande et dans « Mes cartes » : celui de la case quand il a sa lettre, sinon série + numéro.
  function codeVu(rec) { var l = lettreTete(rec.numLettre); return l && typeof rec.num === 'number' ? avecLettre(l, rec.num) : codePour(rec.serie, rec.num); }
  // Texte de la petite case : le numéro seul, « 07 » ou « 001 » (point 561 : plus de lettre de série ; les noms de fichiers la gardent).
  function caseTexte() {
    if (carte.num === null) return '';
    return carte.lettre ? avecLettre(carte.lettre, carte.num) : numTexte(carte.serie, carte.num);
  }

  // Titre → « VapeurDeSousCroute » (sans accents, espaces ni caractères interdits).
  function camel(t) {
    var mots = String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[œŒ]/g, 'oe').replace(/[æÆ]/g, 'ae')
      .split(/[^A-Za-z0-9]+/).filter(Boolean);
    return mots.map(function (m) {
      if (m.length > 1 && m === m.toUpperCase()) m = m.toLowerCase();   // titre tapé en majuscules
      return m.charAt(0).toUpperCase() + m.slice(1);
    }).join('').slice(0, 80);
  }
  function titreEcrit() {
    try { if (window.TMErgo && TMErgo.cardTexts) return TMErgo.cardTexts().title || ''; } catch (e) { console.warn("[TM]", e); }
    return '';
  }
  // Point 527 : nom donné à une carte dont le titre est une image (logo) : champ facultatif _nomCarte du fond de carte.
  // Le titre écrit sur la carte passe toujours avant.
  function fond() { return typeof aLayers === 'object' && aLayers ? aLayers.dragdropdiv0 : null; }
  function nomDonne() { var b = fond(); return b && typeof b._nomCarte === 'string' ? b._nomCarte : ''; }
  function titre() { return titreEcrit() || nomDonne(); }
  function changeNom(v) {
    var b = fond(), n = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!b || n === nomDonne()) return;
    if (n) b._nomCarte = n; else delete b._nomCarte;
    saveToHistory(); majChamps();
  }
  // Audit D2 (15 décembre) : un seul dossier, deux préfixes. CARTE_B07_Titre.png = l'image à imprimer,
  // RAW_B07_Titre.png = le projet modifiable. Triés par nom, les deux groupes se séparent tout seuls.
  // Les anciens noms (CardB07_Titre.png) restent lus (depuisNom).
  // Point 815 (2 janvier 2027) : une série qui finit par un chiffre (« V2 ») prend un tiret avant le numéro : « V2-070 », et non
  // « V2070 » (relu série V, carte 2070). Les autres séries gardent leurs noms ; nettoieSerie ne laisse jamais de tiret dans une série.
  function tiret(serie) { return /\d$/.test(String(serie || '')) ? '-' : ''; }
  function codePour(serie, num) {
    if (num === null || num === undefined || !isFinite(num)) return '';
    return (lettre(serie) ? String(serie).toUpperCase() : (serie || '')) + tiret(serie) + numTexte(serie, num);
  }
  function nomPour(genre, serie, num, t) {
    var c = codePour(serie, num);
    return (genre === 'RAW' ? 'RAW_' : 'CARTE_') + (c ? c + '_' : '') + (camel(t) || 'SansTitre');
  }
  // genre : 'CARTE' (image, par défaut) ou 'RAW' (projet).
  function nomFichier(genre) { return nomPour(genre === 'RAW' ? 'RAW' : 'CARTE', carte.serie, carte.num, titre()); }

  // ---------- Nouvelle carte / carte ouverte ----------
  // Point 308 (18 décembre) : chaque NOUVELLE carte (choix d'un modèle sur l'écran d'accueil, reserver = true) prend le
  // numéro suivant et le réserve tout de suite (A151, puis A152 à la carte d'après), même sans export. Une remise à zéro
  // sans nouvelle carte (démarrage, reprise automatique) propose le numéro sans le réserver.
  function nouvelleCarte(reserver) {
    var c = lireCompteurs();
    carte.serie = c.serie; carte.lettre = ''; carte.rectifiee = false;
    carte.enregistre = false;
    // Numérotation active seulement quand une série a été choisie (ou un numéro tapé sans série et enregistré).
    if (c.serie || (c.prochain[''] !== undefined && !c.horsSerie)) { carte.num = c.prochain[c.serie] || 1; carte.auto = true; }
    else { carte.num = null; carte.auto = false; }
    if (reserver === true) reserve();
    majChamps();
  }
  // Le numéro de la carte en cours est pris : le compteur de sa série passe au suivant.
  function reserve() {
    if (carte.num === null) return;
    var c = lireCompteurs(), k = carte.serie;
    if (k !== c.serie && c.prochain[k] === undefined) return;
    c.prochain[k] = Math.max(c.prochain[k] || 1, carte.num + 1);
    ecrireCompteurs(c);
  }
  // Numéro lu dans un nom de fichier : CARTE_B07_Titre, RAW_B07_Titre, RAW_Souscroute001_Titre ; anciens noms
  // CardB07_Titre, CardSouscroute001_Titre, Card007_Titre (et « (1) » ajouté par le navigateur).
  function depuisNom(nom) {
    var n = String(nom || '').replace(/^.*[\\\/]/, '');
    // Point 815 : « CARTE_V2-070_Titre » = série V2, carte 70 (le tiret ne suit qu'une série qui finit par un chiffre).
    var m = /^(?:Card|CARTE_|RAW_)([A-Za-z0-9]*\d)-(\d{1,4})(?:_|\.|\s|$)/.exec(n) || /^(?:Card|CARTE_|RAW_)([A-Za-z]*?)(\d{1,4})(?:_|\.|\s|$)/.exec(n);
    if (!m) return null;
    return { serie: m[1], num: parseInt(m[2], 10) };
  }
  // Tête d'une sauvegarde ({_jz:1, v, serie, num}) ; nomFichier = nom du RAW ouvert (sinon reprise automatique).
  function depuisSauvegarde(tete, nomFichierOuvert) {
    tete = tete || {};
    carte.enregistre = false; carte.auto = false; carte.lettre = '';
    carte.rectifiee = tete.rectifiee === true;   // point 813 : champ facultatif, absent = éteint
    if (typeof tete.num === 'number' && isFinite(tete.num)) { carte.serie = nettoieSerie(tete.serie); carte.num = tete.num; carte.lettre = lettreTete(tete.numLettre); }
    else {
      var d = nomFichierOuvert ? depuisNom(nomFichierOuvert) : null;
      if (d) { carte.serie = nettoieSerie(d.serie); carte.num = d.num; }
      else if (nomFichierOuvert) { carte.serie = ''; carte.num = null; }
      else if (tete.serie !== undefined) { carte.serie = nettoieSerie(tete.serie); carte.num = null; }
    }
    majChamps();
  }
  // Champs ajoutés à la tête de chaque sauvegarde (facultatifs : absents = pas de numéro).
  function tete() {
    var o = {};
    if (carte.serie) o.serie = carte.serie;
    if (carte.num !== null) o.num = carte.num;
    if (carte.num !== null && carte.lettre) o.numLettre = carte.lettre;
    if (carte.rectifiee) o.rectifiee = true;
    return o;
  }
  // Un fichier (RAW ou image) a été enregistré pour la carte en cours : la carte suivante prendra le numéro d'après.
  function enregistre() {
    if (carte.num === null) return;
    var c = lireCompteurs(), k = carte.serie;
    // Une carte d'une autre série (RAW ancien rouvert) ne touche pas au compteur en cours.
    if (k !== c.serie && !(c.prochain[k] !== undefined)) { carte.enregistre = true; carte.auto = false; return; }
    c.prochain[k] = Math.max(c.prochain[k] || 1, carte.num + 1);
    ecrireCompteurs(c);
    carte.enregistre = true; carte.auto = false;
  }

  // ---------- Champs de la barre de gauche ----------
  var verrou = true;
  function majChamps() {
    var s = $('num-serie'), n = $('num-numero'), v = $('num-verrou'), a = $('num-apercu');
    if (s && document.activeElement !== s) s.value = carte.serie;
    if (n && document.activeElement !== n) n.value = carte.num === null ? '' : carte.lettre + carte.num;
    if (n) n.readOnly = verrou;
    var nc = $('num-nom'), te = nc ? titreEcrit() : '';
    if (nc && document.activeElement !== nc) {
      nc.value = te || nomDonne(); nc.readOnly = !!te;
      nc.title = te ? 'C’est le titre écrit sur la carte. Ce champ se remplit à la main quand la carte n’a pas de titre écrit (logo à la place du titre).' : 'La carte n’a pas de titre écrit : ce nom sert dans la bande de la série et dans le nom des fichiers. Il n’est pas écrit sur la carte.';
    }
    var br = $('num-rectifiee');
    if (br) { br.classList.toggle('on', carte.rectifiee); br.setAttribute('aria-pressed', carte.rectifiee ? 'true' : 'false'); }
    if (v) { v.textContent = verrou ? '🔒' : '🔓'; v.title = verrou ? 'Numéro verrouillé (proposé tout seul). Clic : le modifier à la main.' : 'Numéro modifiable. Clic : le verrouiller.'; }
    if (a) a.textContent = (carte.num === null ? 'Pas de numéro sur la carte (série vide).' : 'Case sur la carte : ' + caseTexte()) + (carte.rectifiee ? (caseRect(modele()) ? ' · mention « CARTE RECTIFIÉE » à sa gauche' : ' · pas de mention sur une corporation') : '');
    // Audit D9 : le nom exact du fichier juste à côté de chaque bouton d'export.
    var nr = $('nom-export-raw'), ni = $('nom-export-image'), nd = $('nom-export-deux');
    if (nr) nr.textContent = nomFichier('RAW') + '.png';
    if (ni) ni.textContent = nomFichier('CARTE') + '.png';
    if (nd) nd.textContent = nomFichier('CARTE') + '.png + ' + nomFichier('RAW') + '.png';
    majDossiers();
  }
  function redessiner() { try { drawProject(); } catch (e) { console.warn("[TM]", e); } majChamps(); }
  function changeSerie(v) {
    var s = nettoieSerie(v);
    if (s === carte.serie) return;
    var c = lireCompteurs();
    carte.serie = s; carte.lettre = '';
    // Nouvelle série = 001 (ou B01) ; une série déjà utilisée reprend à son numéro suivant.
    carte.num = c.prochain[s] || 1; carte.auto = true; carte.enregistre = false;
    c.serie = s; if (c.prochain[s] === undefined) c.prochain[s] = carte.num;
    if (s) delete c.horsSerie; else c.horsSerie = true;
    ecrireCompteurs(c);
    redessiner();
  }
  // Série des PROCHAINES cartes (choix « Dans quelle série ? » au-dessus des types de carte) ; '' = hors série.
  // La carte en cours ne change pas : la nouvelle carte lit ce choix (nouvelleCarte).
  function choisirSerie(v) {
    var s = nettoieSerie(v), c = lireCompteurs();
    c.serie = s; if (s) delete c.horsSerie; else c.horsSerie = true;
    if (s && c.prochain[s] === undefined) c.prochain[s] = 1;
    ecrireCompteurs(c);
  }
  // Point 45 (habillage 4) : « Hors série » / « Quitter la série » : la carte en cours et les suivantes n'ont plus de série
  // ni de numéro, jusqu'au prochain choix d'une série. Les compteurs des séries sont gardés.
  function quitterSerie() {
    var c = lireCompteurs();
    c.serie = ''; c.horsSerie = true; ecrireCompteurs(c);
    carte.serie = ''; carte.num = null; carte.lettre = ''; carte.auto = false; carte.enregistre = false;
    redessiner();
  }
  // Points 92 et 113 (habillage 6) : prochain numéro d'une série = dernier numéro + 1 (après une suppression ou une
  // renumérotation). force = true : peut aussi descendre (renumérotation) ; sinon, seulement quand la carte supprimée était la dernière.
  // Point 109 (habillage 6) : une carte ajoutée en arrière-plan (générée) porte le numéro n : la prochaine carte prend au moins n + 1.
  function auMoins(serie, n) {
    var s = nettoieSerie(serie), c = lireCompteurs();
    if (!s || !(n >= 1)) return;
    if (!(c.prochain[s] > n)) { c.prochain[s] = n + 1; ecrireCompteurs(c); }
  }
  function fixerProchain(serie, n, force) {
    var s = nettoieSerie(serie), c = lireCompteurs();
    if (!s || !(n >= 1)) return;
    c.prochain[s] = force ? n : Math.min(c.prochain[s] || n, Math.max(n, 1));
    ecrireCompteurs(c);
  }
  function changeNumero(v) {
    var n = parseInt(String(v).replace(/\D/g, ''), 10);
    carte.num = isFinite(n) ? n : null; carte.lettre = carte.num === null ? '' : lettreDe(v); carte.auto = false;
    if (carte.num !== null) { var c = lireCompteurs(); if (c.prochain[carte.serie] === undefined) { c.prochain[carte.serie] = carte.num; ecrireCompteurs(c); } }
    redessiner();
  }
  // Point 813 : bouton on / off, propre à chaque carte, gardé dans la tête de la sauvegarde et du RAW (rectifiee: true).
  function changeRectifiee(on) {
    on = !!on; if (on === carte.rectifiee) return;
    carte.rectifiee = on;
    redessiner();
    try { saveToHistory(); } catch (e) { console.warn("[TM]", e); }
  }
  function construire() {
    var sf = $('sf'); if (!sf || $('num-bloc')) return;
    var d = document.createElement('div'); d.id = 'num-bloc';
    d.innerHTML = '<div class="num-ligne"><label for="num-serie">Série</label><input id="num-serie" type="text" maxlength="20" placeholder="B" autocomplete="off" spellcheck="false" title="Une lettre (B : numéro à 2 chiffres, « 07 ») ou un mot (3 chiffres, « 001 »). La case de la carte affiche le numéro seul ; la série reste dans le nom des fichiers">' +
      '<label for="num-numero">Numéro de la carte</label><input id="num-numero" type="text" maxlength="5" readonly autocomplete="off" spellcheck="false" title="Un numéro (210), ou une lettre et un numéro (X71) : la case de la carte affiche ce que tu tapes, pour cette carte seulement"><button type="button" id="num-verrou">🔒</button>' +
      '<button type="button" class="btn-bascule" id="num-rectifiee" aria-pressed="false" title="Allumé : la mention grise « CARTE RECTIFIÉE » s’écrit à gauche de la case du numéro, comme sur les cartes officielles corrigées. Réglage propre à cette carte, gardé dans son RAW">Carte rectifiée</button></div>' +
      '<div class="num-apercu" id="num-apercu"></div>' +
      '<div class="num-ligne-nom"><label for="num-nom">Nom de la carte (bande et fichiers)</label><input id="num-nom" type="text" maxlength="80" placeholder="Titre en image ? Écris le nom ici" autocomplete="off" spellcheck="false"></div>' +
      // Point 134 (habillage 9) : « Valider la carte » est ici, au-dessus des exports (plus dans la bande du haut).
      '<div class="num-boutons"><button type="button" class="btn btn-g num-valider" id="btn-valider-carte" title="Marquer la carte comme finie (aussi fait tout seul à l’export) : un V vert apparaît sur sa vignette">Valider la carte</button>' +
      // Point 143 : « Export image » et « Export RAW » côte à côte, même taille (ils s'empilent si la colonne est étroite).
      '<div class="num-exports"><div class="num-export"><button type="button" class="btn" id="btn-export-image" title="L’image de la carte en 600 DPI, prête à imprimer">Export image</button><span class="num-nom" id="nom-export-image"></span></div>' +
      '<div class="num-export"><button type="button" class="btn" id="btn-export-raw" title="Le projet modifiable (à rouvrir avec « Importer une carte » de l’accueil ou « Ajouter une carte »)">Export RAW</button><span class="num-nom" id="nom-export-raw"></span></div></div>' +
      '<div class="num-export" id="ligne-export-deux" style="display:none"><a href="#" class="sb-item" id="btn-export-deux" title="Écrit l’image et le RAW dans le dossier choisi">Enregistrer les deux</a><span class="num-nom" id="nom-export-deux"></span></div>' +
      '<a href="#" class="sb-item" id="btn-dossiers" style="display:none" title="Choisir le dossier où arrivent l’image et le RAW"><img class="tm-ico tm-picto" src="icones_interface/dossier.svg" alt="">Choisir le dossier d’arrivée</a></div>';
    sf.insertBefore(d, sf.firstChild);
    var s = $('num-serie'), n = $('num-numero');
    s.addEventListener('change', function () { changeSerie(s.value); });
    s.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') s.blur(); });
    n.addEventListener('change', function () { changeNumero(n.value); });
    n.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') n.blur(); });
    var nc = $('num-nom');
    nc.addEventListener('change', function () { changeNom(nc.value); });
    nc.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') nc.blur(); });
    $('num-rectifiee').onclick = function () { changeRectifiee(!carte.rectifiee); };
    $('num-verrou').onclick = function () { verrou = !verrou; majChamps(); if (!verrou) n.focus(); };
    $('btn-export-raw').onclick = function (e) { e.preventDefault(); verifierAvant('raw').then(function (ok) { if (ok) clickSaveProject(); }); };
    $('btn-export-image').onclick = function (e) { e.preventDefault(); verifierAvant('image').then(function (ok) { if (ok) saveProjectCont(false); }); };
    // Point 143 : « Dupliquer pour la carte suivante » est un bouton de la bande du haut (js/series.js).
    $('btn-valider-carte').onclick = function () { if (window.TMSeries && TMSeries.basculerValide) TMSeries.basculerValide(); };
    $('btn-export-deux').onclick = function (e) { e.preventDefault(); verifierAvant('deux').then(function (ok) { if (ok) enregistrerLesDeux(); }); };
    $('btn-dossiers').onclick = function (e) { e.preventDefault(); choisirDossiers(); };
    majChamps();
  }

  // ---------- Case du numéro sur la carte ----------
  // Haut de la petite case (coordonnées de la carte), mesuré sur les images des modèles : x 692 → 738, 24 de haut.
  var CASE_Y = { green_normal: 649, green_small_bottom: 702, green_big_bottom: 599, green_xl_text: 532, green_xl_art: 763,
    blue_normal: 787, blue_big_bottom: 740, blue_big_top: 838, blue_mid_top: 803, blue_xl_top: 928, blue_xl_art: 855,
    red_normal: 695, red_small_bottom: 727, red_xl_text: 604, red_xl_art: 785 };
  function caseRect(tpl) {
    if (tpl === 'prelude') return { x: 977, y: 500, w: 52, h: 26 };
    // Point 284 : la case suit le bandeau FAN MADE quand la hauteur de l'image a été réglée.
    var dB = 0; try { dB = window.TMErgo && TMErgo.imgDecal ? TMErgo.imgDecal(tpl).b : 0; } catch (e) { dB = 0; }
    if (CASE_Y[tpl] !== undefined) return { x: 692, y: CASE_Y[tpl] + dB, w: 46, h: 24 };
    return null;   // corporation : pas de case
  }
  function modele() {
    try { if (window.TMErgo && TMErgo.templateName) return TMErgo.templateName(); } catch (e) { console.warn("[TM]", e); }
    return typeof currentTemplateName !== 'undefined' ? currentTemplateName : '';
  }
  // Point 813 : « CARTE RECTIFIÉE », sur une ligne, à gauche de la case (placement A choisi par Julien) : Pagella 17, gris #353535
  // à 47 % (« qu'on la devine à peine », jamais noire), alignée à droite 8 px avant la case, à mi-hauteur de la case.
  // MENTION_BLEUE : sur les cartes bleues, la bande courbe descend jusqu'à la case : mention plus petite et un peu plus basse.
  var MENTION = { taille: 17, ecart: 8, couleur: '#353535', alpha: 0.47 }, MENTION_BLEUE = { taille: 14, dy: 7 };
  function mentionRegle(tpl) { return /^blue_/.test(tpl) ? MENTION_BLEUE : null; }
  function mention(tpl) {
    var r = caseRect(tpl); if (!r || !carte.rectifiee) return null;
    var g = mentionRegle(tpl) || {};
    return { texte: 'CARTE RECTIFIÉE', taille: g.taille || MENTION.taille, x: r.x - MENTION.ecart, y: r.y + r.h / 2 + (g.dy || 0) };
  }
  function dessinerMention(ctx) {
    var m = mention(modele()); if (!m) return;
    ctx.save();
    ctx.font = m.taille + 'px Pagella'; ctx.fillStyle = MENTION.couleur; ctx.globalAlpha = MENTION.alpha;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(m.texte, m.x, m.y + 1);
    ctx.restore();
  }
  function dessiner(ctx) {
    dessinerMention(ctx);
    var t = caseTexte(); if (!t) return;
    var r = caseRect(modele()); if (!r) return;
    ctx.save();
    var taille = 17, maxW = r.w - 8;
    ctx.font = taille + 'px Prototype';
    var w = ctx.measureText(t).width;
    if (w > maxW) { taille = Math.max(9, Math.floor(taille * maxW / w)); ctx.font = taille + 'px Prototype'; }
    ctx.fillStyle = '#353535'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t, r.x + r.w / 2, r.y + r.h / 2 + 1);
    ctx.restore();
  }

  // ---------- Chemin complet du dossier, pour mémoire (points 495 et 496) ----------
  // Un site n'a jamais accès au chemin d'un dossier : le navigateur ne donne que son nom. Le chemin est donc collé une fois par Julien dans
  // Paramètres › Enregistrement, et montré aux deux endroits. Simple rappel : il n'est ni contrôlé ni utilisé pour écrire.
  var LS_CHEMIN = 'tm_chemin_dossier';
  // « Copier en tant que chemin » de Windows ajoute des guillemets.
  function changeChemin(v) { v = String(v || '').trim().replace(/^"(.*)"$/, '$1').replace(/(.)[\\/]+$/, '$1').slice(0, 300); lsSet(LS_CHEMIN, v || null); majDossiers(); if (window.TMBackup) TMBackup.majReglage(); return v; }
  // Le chemin remplace le nom quand il finit par ce dossier ; sinon les deux sont écrits (les deux dossiers peuvent être différents).
  function cheminTexte(nom) {
    var c = lsGet(LS_CHEMIN); if (!c) return '« ' + nom + ' »';
    return c.split(/[\\/]/).pop().toLowerCase() === String(nom).toLowerCase() ? c : '« ' + nom + ' » (chemin noté : ' + c + ')';
  }

  // ---------- Dossiers d'arrivée automatiques (option, Chrome / Edge) ----------
  var LS_OPT = 'tm_dossiers_auto', dossiers = { raw: null, image: null }, dossiersLus = false;
  function optionActive() { return lsGet(LS_OPT) === '1'; }
  function possible() { return typeof window.showDirectoryPicker === 'function'; }
  function majDossiers() {
    var on = optionActive(), b2 = $('ligne-export-deux'), bd = $('btn-dossiers');
    if (b2) b2.style.display = on ? '' : 'none';
    if (bd) { bd.style.display = on ? '' : 'none'; bd.innerHTML = '<img class="tm-ico tm-picto" src="icones_interface/dossier.svg" alt="">' + (dossiers.raw ? 'Dossier : ' + esc(cheminTexte(dossiers.raw.name)) : 'Choisir le dossier d’arrivée'); }
    var cb = $('cb-dossiers'); if (cb) cb.checked = on;
  }
  function base() {
    return new Promise(function (ok, ko) {
      if (!window.indexedDB) { ko(new Error('pas de base')); return; }
      var r = indexedDB.open('tm_dossiers', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('h'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
    });
  }
  // Point 296 : dossiers retenus sous un autre nom (export d'une série : « serieImages », « serieRaw »).
  function dossierGarde(cle) { return base().then(function (db) { return new Promise(function (ok) { var r = db.transaction('h', 'readonly').objectStore('h').get(cle); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function garderDossier(cle, d) { return base().then(function (db) { return new Promise(function (ok) { var t = db.transaction('h', 'readwrite'); t.objectStore('h').put(d, cle); t.oncomplete = t.onerror = t.onabort = function () { ok(); }; }); }).catch(function (e) { console.warn('[TM]', e); }); }
  function garderDossiers() {
    return base().then(function (db) { return new Promise(function (ok) { var tx = db.transaction('h', 'readwrite'); tx.objectStore('h').put(dossiers.raw, 'raw'); tx.objectStore('h').put(dossiers.image, 'image'); tx.oncomplete = function () { ok(); }; tx.onerror = function () { ok(); }; }); }).catch(function () {});
  }
  function lireDossiers() {
    if (dossiersLus) return Promise.resolve();
    return base().then(function (db) { return new Promise(function (ok) {
      var tx = db.transaction('h', 'readonly'), st = tx.objectStore('h'), a = st.get('raw'), b = st.get('image');
      tx.oncomplete = function () { dossiers.raw = a.result || null; dossiers.image = b.result || null; dossiersLus = true; ok(); };
      tx.onerror = function () { dossiersLus = true; ok(); };
    }); }).catch(function () { dossiersLus = true; });
  }
  function activerOption(on) {
    if (on && !possible()) { lsSet(LS_OPT, null); majDossiers(); TMDialogue.alerte('Les dossiers d’arrivée automatiques ne marchent que dans Chrome ou Edge (sur ordinateur).'); return; }
    lsSet(LS_OPT, on ? '1' : null);
    if (on) lireDossiers().then(majDossiers);
    majDossiers();
  }
  // Idée incluse : reprendre après le plus grand numéro de la série trouvé dans les dossiers.
  function plusGrandNumero() {
    var s = carte.serie, re = new RegExp('^(?:Card|CARTE_|RAW_)' + (lettre(s) ? s.toUpperCase() : s) + tiret(s) + '(\\d{1,4})_', lettre(s) ? 'i' : ''), max = 0;
    var listes = [dossiers.raw, dossiers.image].filter(Boolean).map(function (d) {
      return (async function () { try { for await (var k of d.keys()) { var m = re.exec(k); if (m) max = Math.max(max, parseInt(m[1], 10)); } } catch (e) { console.warn("[TM]", e); } })();
    });
    return Promise.all(listes).then(function () { return max; });
  }
  function apresScan(max) {
    if (!max) return;
    var c = lireCompteurs();
    if ((c.prochain[carte.serie] || 1) <= max) { c.prochain[carte.serie] = max + 1; ecrireCompteurs(c); }
    if (carte.auto && carte.num !== null && carte.num <= max) { carte.num = max + 1; redessiner(); toast('Numéro repris après le plus grand trouvé dans les dossiers : ' + caseTexte() + '.'); }
  }
  function choisirDossiers() {
    if (!possible()) { TMDialogue.alerte('Les dossiers d’arrivée automatiques ne marchent que dans Chrome ou Edge (sur ordinateur).'); return; }
    // Audit D2 : un seul dossier pour les images (CARTE_…) et les projets (RAW_…).
    window.showDirectoryPicker({ id: 'tm-raw', mode: 'readwrite' }).then(function (a) {
      dossiers.raw = a; dossiers.image = a; dossiersLus = true;
      garderDossiers(); majDossiers();
      return plusGrandNumero().then(apresScan);
    }).catch(function (e) { if (e && e.name !== 'AbortError') TMDialogue.alerte('Dossier impossible à utiliser : ' + (e.message || e)); majDossiers(); });
  }
  function permission(d) {
    var o = { mode: 'readwrite' };
    return d.queryPermission(o).then(function (p) { return p === 'granted' ? p : d.requestPermission(o); });
  }
  function existe(d, nom) { return d.getFileHandle(nom).then(function () { return true; }, function () { return false; }); }
  function ecrire(d, nom, blob) {
    return d.getFileHandle(nom, { create: true }).then(function (h) { return h.createWritable(); }).then(function (w) { return w.write(blob).then(function () { return w.close(); }); });
  }
  // Une seule boîte quand un fichier existe déjà : Remplacer / Garder les deux (_v2) / Annuler.
  function demander(nom) {
    return new Promise(function (ok) {
      var o = document.createElement('div'); o.className = 'overlay'; o.id = 'num-conflit';
      o.innerHTML = '<div class="modal" style="width:min(460px,94vw)"><h3>Fichier déjà présent</h3><p>« ' + String(nom).replace(/[<>&]/g, '') + ' » existe déjà dans un des dossiers.</p>' +
        '<div class="mact"><button class="btn btn-p" type="button" data-r="remplacer">Remplacer</button><button class="btn btn-g" type="button" data-r="garder">Garder les deux (_v2)</button><button class="btn btn-g" type="button" data-r="annuler">Annuler</button></div></div>';
      document.body.appendChild(o);
      o.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { o.remove(); ok(b.getAttribute('data-r')); }; });
    });
  }
  function enregistrerLesDeux() {
    if (!possible()) { TMDialogue.alerte('Les dossiers d’arrivée automatiques ne marchent que dans Chrome ou Edge (sur ordinateur).'); return; }
    lireDossiers().then(function () {
      if (!dossiers.raw || !dossiers.image) { choisirDossiers(); return; }
      var nom = nomFichier('CARTE'), nomR = nomFichier('RAW');
      // Fichiers fabriqués tout de suite (la carte ne doit pas changer pendant les questions).
      var raw = rawBlob(), img = imageBlob();
      return permission(dossiers.raw).then(function (p1) { return permission(dossiers.image).then(function (p2) { return p1 === 'granted' && p2 === 'granted'; }); }).then(function (ok) {
        if (!ok) { TMDialogue.alerte('Autorisation refusée : les fichiers n’ont pas été écrits.'); return; }
        return Promise.all([existe(dossiers.raw, nomR + '.png'), existe(dossiers.image, nom + '.png')]).then(function (ex) {
          if (!ex[0] && !ex[1]) return '';
          return demander(nom + '.png').then(function (r) {
            if (r === 'remplacer') return '';
            if (r !== 'garder') return null;
            var k = 2;
            function libre() { var v = '_v' + k; return Promise.all([existe(dossiers.raw, nomR + v + '.png'), existe(dossiers.image, nom + v + '.png')]).then(function (e2) { if (!e2[0] && !e2[1]) return v; k++; return libre(); }); }
            return libre();
          });
        }).then(function (v) {
          if (v === null) { toast('Enregistrement annulé.'); return; }
          return Promise.all([ecrire(dossiers.raw, nomR + v + '.png', raw), ecrire(dossiers.image, nom + v + '.png', img)]).then(function () {
            enregistre(); majChamps();
            if (window.TMCartes) { TMCartes.exporte('raw'); TMCartes.exporte('image'); }
            toast('Enregistré dans « ' + dossiers.raw.name + ' » : ' + nom + v + '.png et ' + nomR + v + '.png.');
          });
        });
      });
    }).catch(function (e) { TMDialogue.alerte('Enregistrement impossible : ' + ((e && e.message) || e)); });
  }
  // Audit D1 : vérification juste avant l'export (textes d'exemple, titre, illustration absente ou floue, équilibrage).
  function oublis() {
    var o = [];
    try {
      var E = window.TMErgo, t = E.cardTexts(), L = window.aLayers || {};
      if (!t.title) o.push('Le titre est encore « NOM DE LA CARTE » (ou vide).');
      var exemples = [].concat(knownTexts('description'), knownTexts('flavor'), knownTexts('card_name'));
      if (typeof DESC_PLACEHOLDERS !== 'undefined') exemples = exemples.concat(DESC_PLACEHOLDERS);
      var vus = {};
      for (var k in L) { var l = L[k]; if (l && l.type === 'text' && !(l.role === 'title' || k === t.titleId)) { var d = String(l.data || '').trim(); if (d && exemples.indexOf(d) >= 0 && !vus[d]) { vus[d] = 1; o.push('Texte d’exemple encore sur la carte : « ' + (d.length > 60 ? d.slice(0, 57) + '…' : d) + ' ».'); } } }
      var art = E.artLayer && E.artLayer();
      if (!art && t.kind !== 'corporation') o.push('Pas d’illustration.');
      else if (art && E.artDpi) { var dpi = E.artDpi(art); if (dpi && dpi < 200) o.push('Illustration floue à l’impression (' + dpi + ' dpi, il faut 300).'); }
      if (art && art._brouillon) o.push('Illustration encore en brouillon : « Améliorer cette image », à droite de la carte ou dans l’Atelier d’images, en dessine une version finie.');
      var v = window.TMAssist && TMAssist.verdictCourant ? TMAssist.verdictCourant() : null;
      if (v === 'bad') o.push('Équilibrage en rouge (onglet ⚖️ Équilibrage).');
    } catch (e) { console.warn('Vérification avant export :', e); }
    return o;
  }
  function verifierAvant(genre) {
    if (genre === 'raw') return Promise.resolve(true);   // le RAW est un projet en cours : il s'enregistre sans question
    var o = oublis();
    if (!o.length || !window.TMDialogue) return Promise.resolve(true);
    return TMDialogue.confirmer('Avant d’exporter, à vérifier :\n• ' + o.join('\n• '), { titre: 'Vérification avant export', oui: 'Exporter quand même', non: 'Corriger d’abord' });
  }
  function rawBlob() { return window.TMExport.rawBlob(); }
  function imageBlob() { return window.TMExport.imageBlob(); }

  function init() {
    construire();
    var cb = $('cb-dossiers'); if (cb) cb.onchange = function () { activerOption(cb.checked); };
    var ch = $('chemin-dossier'); if (ch) { ch.value = lsGet(LS_CHEMIN) || ''; ch.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') ch.blur(); }); ch.addEventListener('change', function () { ch.value = changeChemin(ch.value); }); }
    if (optionActive()) lireDossiers().then(majDossiers);
    // Le titre change : l'aperçu du nom de fichier suit (relu de temps en temps, sans calcul lourd).
    setInterval(function () { var a = $('num-apercu'); if (a && a.offsetParent) majChamps(); }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TMNum = { titre: titre, nomDonne: nomDonne, nouvelleCarte: nouvelleCarte, reserve: reserve, depuisSauvegarde: depuisSauvegarde, depuisNom: depuisNom, tete: tete, enregistre: enregistre,
    nomFichier: nomFichier, nomPour: nomPour, codePour: codePour, codeVu: codeVu, nettoieSerie: nettoieSerie, oublis: oublis, verifierAvant: verifierAvant, camel: camel, caseTexte: caseTexte, caseRect: caseRect, dessiner: dessiner, changeSerie: changeSerie, changeNumero: changeNumero, changeRectifiee: changeRectifiee, mention: mention, quitterSerie: quitterSerie, choisirSerie: choisirSerie, fixerProchain: fixerProchain, auMoins: auMoins,
    etat: function () { var o = { serie: carte.serie, num: carte.num, auto: carte.auto, enregistre: carte.enregistre, compteurs: lireCompteurs() }; if (carte.lettre) o.numLettre = carte.lettre; if (carte.rectifiee) o.rectifiee = true; return o; },
    disque: { possible: possible, lire: dossierGarde, garder: garderDossier, permission: permission, ecrire: ecrire },
    activerOption: activerOption, majChamps: majChamps, cheminTexte: cheminTexte };
})();
