// ============================================================
// FONCTIONS SETTINGS
// ============================================================
function openSettings() {
  document.getElementById('settings-overlay').classList.remove('hidden');
  // Sync état checkbox watermark
  document.getElementById('cb-watermark').checked = WATERMARK_ON;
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
  document.getElementById('stab-help').style.display = tab === 'help' ? '' : 'none';
  document.getElementById('stab-tos').style.display = tab === 'tos' ? '' : 'none';
  document.getElementById('tab-params').classList.toggle('active', tab === 'params');
  document.getElementById('tab-help').classList.toggle('active', tab === 'help');
  document.getElementById('tab-tos').classList.toggle('active', tab === 'tos');
}

function setLang(lang) {
  LANG = lang;
  localStorage.setItem('tm_lang', lang);
  applyLang();
}

function toggleWatermark(on) {
  WATERMARK_ON = on;
  localStorage.setItem('tm_watermark', on ? '1' : '0');
  var wm = document.getElementById('shortcuts-watermark');
  if (wm) wm.classList.toggle('hidden', !on);
}

function resetLayout() {
  localStorage.removeItem('tm_layout_vert');
  localStorage.removeItem('tm_layout_horiz');
  location.reload();
}

function resetTutorial() {
  localStorage.removeItem('tm_tutorial_done');
  TUTORIAL_DONE = false;
  var btn = document.querySelector('.smod-btn[onclick="resetTutorial()"]');
  if (btn) {
    btn.textContent = LANG === 'fr' ? '✓ Sera actif au prochain lancement' : '✓ Will activate on next launch';
    setTimeout(function() { btn.textContent = t('tuto_reset_btn'); }, 2500);
  }
}

// ============================================================
// INVITATION TUTORIEL (écran de démarrage)
// ============================================================
function injectTutoInvite() {
  if (TUTORIAL_DONE) return;
  var startScreen = document.getElementById('start-screen');
  if (!startScreen) return;
  if (document.getElementById('tuto-invite')) return;
  var div = document.createElement('div');
  div.id = 'tuto-invite';
  div.innerHTML = '<p>' + t('tuto_invite_text') + '</p>' +
    '<div class="tuto-invite-btns">' +
    '<button class="sbtn sbtn-ghost" id="tuto-invite-skip" onclick="skipTutoInvite()">' + t('tuto_invite_skip') + '</button>' +
    '<button class="sbtn sbtn-primary" id="tuto-invite-start" onclick="startTutorial()">' + t('tuto_invite_start') + '</button>' +
    '</div>';
  startScreen.appendChild(div);
}

function skipTutoInvite() {
  TUTORIAL_DONE = true;
  localStorage.setItem('tm_tutorial_done', '1');
  var inv = document.getElementById('tuto-invite');
  if (inv) inv.remove();
}

// ============================================================
// TUTORIEL — Coach marks
// ============================================================
var tutStep = 0;
var _tutAutoListeners = []; // listeners de détection auto, nettoyés entre étapes

// Cibles des étapes : sélecteur CSS ou null
var TUT_TARGETS = [
  '#mySidebar',               // 0 — Sidebar
  '.sb-two-cols',             // 1 — Ajouter éléments (grille icônes)
  '#cmcanvas',                // 2 — Déplacer
  '#cmcanvas',                // 3 — Redimensionner
  '#layer-panel',             // 4 — Panneau calques
  '#so',                      // 5 — Image locale
  '#sq',                      // 6 — Prérequis
  null,                       // 7 — Ajuster prérequis
  null,                       // 8 — Fond autres
  '#shortcuts-watermark'      // 9 — Raccourcis (pointer la zone filigrane)
];

function startTutorial() {
  skipTutoInvite();
  startTemplate('green_normal');
  tutStep = 0;
  document.getElementById('tutorial-overlay').classList.remove('hidden');
  // Rendre le backdrop non-bloquant (clics passent au travers)
  document.getElementById('tutorial-backdrop').style.pointerEvents = 'none';
  // Activer le filigrane raccourcis pour l'étape 9
  if (!WATERMARK_ON) {
    var wm = document.getElementById('shortcuts-watermark');
    if (wm) wm.classList.remove('hidden');
  }
  showTutStep(0);
  _tutStartPositionLoop();
}

function showTutStep(step) {
  var steps = t('tut_steps');
  if (!steps || step >= steps.length) { endTutorial(); return; }
  var s = steps[step];
  var total = steps.length;
  document.getElementById('tut-step-label').textContent = (LANG === 'fr' ? 'Étape ' : 'Step ') + (step+1) + ' ' + t('tut_of') + ' ' + total;
  document.getElementById('tut-title').textContent = s.title;
  document.getElementById('tut-text').innerHTML = s.text;
  var nextBtn = document.getElementById('tut-next-btn');
  nextBtn.textContent = (step === total-1) ? t('tut_finish') : t('tut_next');
  document.getElementById('tut-skip-btn').textContent = t('tut_skip');

  // Nettoyer les listeners de détection auto de l'étape précédente
  _tutCleanAutoListeners();

  // Installer la détection auto si l'étape le demande
  if (s.auto) _tutInstallAutoDetect(step);

  positionTutBubble(step);
}

function _tutCleanAutoListeners() {
  for (var i = 0; i < _tutAutoListeners.length; i++) {
    var l = _tutAutoListeners[i];
    l.el.removeEventListener(l.evt, l.fn);
  }
  _tutAutoListeners = [];
}

function _tutAddAutoListener(el, evt, fn) {
  if (!el) return;
  el.addEventListener(evt, fn);
  _tutAutoListeners.push({el: el, evt: evt, fn: fn});
}

function _tutInstallAutoDetect(step) {
  // Étape 1 — ajout d'éléments : détecter clic sur icônes ou items sidebar
  if (step === 1) {
    var fired = false;
    var icons = document.querySelectorAll('.sb-icon');
    icons.forEach(function(icon) {
      _tutAddAutoListener(icon, 'click', function() {
        if (!fired && tutStep === 1) { fired = true; setTimeout(tutorialAutoAdvance, 600); }
      });
    });
    var sbItems = document.querySelectorAll('.sb-item');
    sbItems.forEach(function(item) {
      _tutAddAutoListener(item, 'click', function() {
        if (!fired && tutStep === 1) { fired = true; setTimeout(tutorialAutoAdvance, 600); }
      });
    });
    // Détecter aussi les clics sur les sb-sec-btn (onglets) — point 5
    var secBtns = document.querySelectorAll('.sb-sec-btn');
    secBtns.forEach(function(btn) {
      _tutAddAutoListener(btn, 'click', function() {
        // On NE fait PAS avancer le tuto au clic sur un onglet
      });
    });
  }
  // Étape 2 — déplacer : détecter mouseup sur canvas après drag (pas resize)
  if (step === 2) {
    var fired2 = false;
    _tutAddAutoListener(document, 'mouseup', function() {
      if (!fired2 && tutStep === 2 && layerToDrag !== null && !resizeHandle) {
        fired2 = true; setTimeout(tutorialAutoAdvance, 400);
      }
    });
  }
  // Étape 3 — redimensionner : détecter mouseup sur canvas après resize
  if (step === 3) {
    var fired3 = false;
    _tutAddAutoListener(document, 'mouseup', function() {
      if (!fired3 && tutStep === 3 && layerToDrag !== null && resizeHandle) {
        fired3 = true; setTimeout(tutorialAutoAdvance, 400);
      }
    });
  }
  // Étape 4 — ordre calques : détecter dragend dans layerlist
  if (step === 4) {
    var fired4 = false;
    var ll = document.getElementById('layerlist');
    _tutAddAutoListener(ll, 'dragend', function() {
      if (!fired4 && tutStep === 4) { fired4 = true; setTimeout(tutorialAutoAdvance, 400); }
    });
  }
  // Étape 5 — image locale : détecter clic sur le sb-item image locale
  if (step === 5) {
    var fired5 = false;
    var localBtn = document.querySelector('#so .sb-item:nth-child(6)');
    if (!localBtn) localBtn = document.querySelector('[onclick*="fileselection"]');
    _tutAddAutoListener(localBtn, 'click', function() {
      if (!fired5 && tutStep === 5) { fired5 = true; setTimeout(tutorialAutoAdvance, 400); }
    });
  }
  // Étape 6 — prérequis : détecter clic sur icône dans #sq
  if (step === 6) {
    var fired6 = false;
    var reqIcons = document.querySelectorAll('#sq .sb-icon');
    reqIcons.forEach(function(icon) {
      _tutAddAutoListener(icon, 'click', function() {
        if (!fired6 && tutStep === 6) { fired6 = true; setTimeout(tutorialAutoAdvance, 600); }
      });
    });
  }
  // Étape 8 — fond autres : détecter changement de la checkbox inputobg
  if (step === 8) {
    var fired8 = false;
    var obgCb = document.getElementById('inputobg');
    _tutAddAutoListener(obgCb, 'change', function() {
      if (!fired8 && tutStep === 8 && this.checked) { fired8 = true; setTimeout(tutorialAutoAdvance, 400); }
    });
  }
}

function tutorialAutoAdvance() {
  tutStep++;
  var steps = t('tut_steps');
  if (tutStep >= steps.length) { endTutorial(); return; }
  showTutStep(tutStep);
}

var _tutPositionRAF = null;
function _tutStartPositionLoop() {
  if (_tutPositionRAF) return;
  function loop() {
    if (document.getElementById('tutorial-overlay').classList.contains('hidden')) {
      _tutPositionRAF = null; return;
    }
    positionTutBubble(tutStep);
    _tutPositionRAF = requestAnimationFrame(loop);
  }
  _tutPositionRAF = requestAnimationFrame(loop);
}

function positionTutBubble(step) {
  var bubble = document.getElementById('tutorial-bubble');
  var overlay = document.getElementById('tutorial-overlay');
  // Supprimer ancien highlight
  var oldHl = overlay.querySelector('.tut-highlight');
  if (oldHl) oldHl.remove();

  var target = TUT_TARGETS[step] ? document.querySelector(TUT_TARGETS[step]) : null;
  bubble.className = 'arrow-left'; // reset

  if (target) {
    var rect = target.getBoundingClientRect();
    var bW = 280, bH = 220;
    var left, top, arrowClass;

    if (rect.right + bW + 20 < window.innerWidth) {
      left = rect.right + 12;
      top = Math.max(10, rect.top + rect.height/2 - bH/2);
      arrowClass = 'arrow-left';
    } else if (rect.left - bW - 20 > 0) {
      left = rect.left - bW - 12;
      top = Math.max(10, rect.top + rect.height/2 - bH/2);
      arrowClass = 'arrow-right';
    } else if (rect.top - bH - 20 > 0) {
      left = Math.max(10, rect.left + rect.width/2 - bW/2);
      top = rect.top - bH - 12;
      arrowClass = 'arrow-bottom';
    } else {
      left = Math.max(10, rect.left + rect.width/2 - bW/2);
      top = rect.bottom + 12;
      arrowClass = 'arrow-top';
    }

    left = Math.min(left, window.innerWidth - bW - 10);
    top  = Math.min(top,  window.innerHeight - bH - 10);
    bubble.style.left = left + 'px';
    bubble.style.top  = top + 'px';
    bubble.style.transform = '';
    bubble.className = arrowClass;

    // Highlight dynamique
    var hl = document.createElement('div');
    hl.className = 'tut-highlight';
    hl.style.left   = (rect.left - 4) + 'px';
    hl.style.top    = (rect.top  - 4) + 'px';
    hl.style.width  = (rect.width  + 8) + 'px';
    hl.style.height = (rect.height + 8) + 'px';
    overlay.appendChild(hl);
  } else {
    bubble.style.left = '50%';
    bubble.style.top  = '50%';
    bubble.style.transform = 'translate(-50%,-50%)';
    bubble.className = '';
  }
}

function tutorialNext() {
  _tutCleanAutoListeners();
  tutStep++;
  var steps = t('tut_steps');
  if (tutStep >= steps.length) { endTutorial(); return; }
  showTutStep(tutStep);
}

function tutorialSkip() { endTutorial(); }

function endTutorial() {
  _tutCleanAutoListeners();
  _tutPositionRAF = null; // stoppe la boucle RAF
  document.getElementById('tutorial-overlay').classList.add('hidden');
  document.querySelectorAll('.tut-highlight').forEach(function(el){ el.remove(); });
  TUTORIAL_DONE = true;
  localStorage.setItem('tm_tutorial_done', '1');
  // Remettre le filigrane dans son état initial si on l'avait forcé
  if (!WATERMARK_ON) {
    var wm = document.getElementById('shortcuts-watermark');
    if (wm) wm.classList.add('hidden');
  }
}
