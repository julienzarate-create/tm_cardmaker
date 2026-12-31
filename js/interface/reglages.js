// ============================================================
// FENÊTRE ⚙️ PARAMÈTRES
// Point 225 (16 décembre) : le tutoriel est retiré (bulles, invitation à la première visite, bouton « Réactiver »).
// Point 224 : le filigrane des raccourcis aussi ; la liste des touches reste dans l'onglet « Aide ».
// ============================================================
function openSettings() {
  document.getElementById('settings-overlay').classList.remove('hidden');
  var cb = document.getElementById('cb-expert'); if (cb) cb.checked = modeExpert();
  majBoutonExpertReglages();
  if (window.TMOptim) TMOptim.majMode();
  rangerReglages();
}
// Point 221 : sections toujours dans le même ordre, de la plus utile à la plus rare
// (certaines sont ajoutées par d'autres fichiers : clés et dépenses par aide-ecriture.js, journal par journal.js).
function rangerReglages() {
  var host = document.getElementById('stab-params'); if (!host) return;
  ['reglages-affichage', 'regles-section', 'polices-section', 'keys-section', 'depenses-section', 'memoire-section', 'reglages-enregistrement', 'journal-section'].forEach(function (id) {
    var el = document.getElementById(id); if (el) host.appendChild(el);
  });
}
function closeSettings() {
  document.getElementById('settings-overlay').classList.add('hidden');
}
// Fermer en cliquant hors de la modale
document.getElementById('settings-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeSettings();
});

function switchSettingsTab(tab) {
  document.getElementById('stab-params').style.display = tab === 'params' ? '' : 'none';
  document.getElementById('stab-optim').style.display = tab === 'optim' ? '' : 'none';   // point 712
  document.getElementById('stab-charte').style.display = tab === 'charte' ? '' : 'none';   // points 745 et 750
  if (tab === 'charte' && window.TMChartePage) TMChartePage.ouvrir();
  document.getElementById('tab-charte').classList.toggle('active', tab === 'charte');
  document.getElementById('stab-help').style.display = tab === 'help' ? '' : 'none';
  document.getElementById('stab-tos').style.display = tab === 'tos' ? '' : 'none';
  document.getElementById('tab-params').classList.toggle('active', tab === 'params');
  document.getElementById('tab-optim').classList.toggle('active', tab === 'optim');
  document.getElementById('tab-help').classList.toggle('active', tab === 'help');
  document.getElementById('tab-tos').classList.toggle('active', tab === 'tos');
}

function resetLayout() {
  localStorage.removeItem('tm_layout_vert');
  localStorage.removeItem('tm_layout_horiz');
  location.reload();
}

// ---------- Mode expert (points 230, 234 à 236) ----------
// Une case dans ⚙️ Paramètres. Cochée : les réglages précis d'un calque réapparaissent (épaisseur des contours rouge et
// jaune, menu « Préréglage », interligne, police). Retenu dans ce navigateur.
function modeExpert() { return lsGet('tm_mode_expert') === '1'; }
// Point 136 (habillage 9, audit E4) : les trois « Mode expert » du site (ici, onglet Équilibrage, « Analyser une série »)
// ont le même aspect : un bouton « Mode expert », violet quand il est actif (« Mode expert : activé »). La case cachée
// #cb-expert reste (même réglage qu'avant).
function majBoutonExpertReglages() {
  var b = document.getElementById('btn-expert-reglages'); if (!b) return;
  var on = modeExpert();
  b.classList.toggle('on', on); b.textContent = on ? 'Mode expert : activé' : 'Mode expert';
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
}
function appliquerModeExpert(on) {
  lsSet('tm_mode_expert', on ? '1' : null);
  document.body.classList.toggle('mode-expert', !!on);
  var cb = document.getElementById('cb-expert'); if (cb) cb.checked = !!on;
  majBoutonExpertReglages();
}
(function () {
  var cb = document.getElementById('cb-expert');
  if (cb && !document.getElementById('btn-expert-reglages')) {
    var b = document.createElement('button'); b.type = 'button'; b.id = 'btn-expert-reglages'; b.className = 'as-btn alt tm-expert';
    b.title = 'Activé : les réglages précis d’un calque réapparaissent (épaisseur des contours, préréglages, interligne, police).';
    b.onclick = function () { appliquerModeExpert(!modeExpert()); };
    cb.style.display = 'none'; cb.parentNode.insertBefore(b, cb);
  }
  appliquerModeExpert(modeExpert());
  if (cb) cb.addEventListener('change', function () { appliquerModeExpert(cb.checked); });
})();

// ---------- Point 158 (habillage 10) : « Taille automatique du titre », éteinte par défaut ----------
(function () {
  var cb = document.getElementById('cb-titre-auto'); if (!cb) return;
  cb.checked = lsGet('tm_titre_auto') === '1';
  cb.addEventListener('change', function () {
    lsSet('tm_titre_auto', cb.checked ? '1' : null);
    if (typeof drawProject === 'function') try { drawProject(); } catch (e) {}
  });
})();

// ---------- Point 309 (24 décembre) : « Animation réduite » : écran d'accueil immobile ----------
(function () {
  var cb = document.getElementById('cb-anim-reduite'); if (!cb || !window.TMAccueilAnime) return;
  cb.checked = TMAccueilAnime.reduite();
  cb.addEventListener('change', function () { TMAccueilAnime.reduire(cb.checked); });
})();
