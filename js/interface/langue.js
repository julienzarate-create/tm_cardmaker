// ============================================================
// SYSTÈME I18N — Traductions FR / EN
// ============================================================

// ============================================================
// APPLICATION DE LA LANGUE
// ============================================================
function applyLang() {
  // Boutons lang toggle
  document.getElementById('lang-fr').classList.toggle('active', LANG === 'fr');
  document.getElementById('lang-en').classList.toggle('active', LANG === 'en');

  // Écran de démarrage
  var startSub = document.querySelector('.start-sub');
  if (startSub) startSub.textContent = t('start_subtitle');
  var startLoad = document.querySelector('.start-actions .sbtn-ghost');
  if (startLoad) startLoad.textContent = t('start_load');
  var tplLabel = document.querySelector('.tpl-label');
  if (tplLabel) tplLabel.textContent = t('start_choose');

  // Cartes template écran démarrage
  var tplCards = document.querySelectorAll('.tpl-card');
  var tplKeys = [
    {name:'tpl_green_name', sub:'tpl_green_sub'},
    {name:'tpl_blue_name',  sub:'tpl_blue_sub'},
    {name:'tpl_red_name',   sub:'tpl_red_sub'},
    {name:'tpl_prelude_name', sub:'tpl_prelude_sub'},
    {name:'tpl_corp_name',  sub:'tpl_corp_sub'}
  ];
  tplCards.forEach(function(card, i) {
    if (tplKeys[i]) {
      var nm = card.querySelector('.tpl-name');
      var sb = card.querySelector('.tpl-sub');
      if (nm) nm.textContent = t(tplKeys[i].name);
      if (sb) sb.textContent = t(tplKeys[i].sub);
    }
  });

  // Invitation tutoriel
  var tutp = document.querySelector('#tuto-invite p');
  if (tutp) tutp.textContent = t('tuto_invite_text');
  var tutStart = document.getElementById('tuto-invite-start');
  if (tutStart) tutStart.textContent = t('tuto_invite_start');
  var tutSkipInv = document.getElementById('tuto-invite-skip');
  if (tutSkipInv) tutSkipInv.textContent = t('tuto_invite_skip');

  // Sidebar
  var sbSpan = document.querySelector('.sb-title span');
  if (sbSpan) sbSpan.textContent = t('sb_subtitle');
  var btnUndo = document.getElementById('btn-undo');
  if (btnUndo) btnUndo.textContent = t('btn_undo');
  var btnRedo = document.getElementById('btn-redo');
  if (btnRedo) btnRedo.textContent = t('btn_redo');
  var newBtn = document.querySelector('.new-btn');
  if (newBtn) newBtn.textContent = t('btn_new');

  // Sections sidebar
  var sectionMap = {
    'sf': 'sec_file', 'st': 'sec_tags', 'sv': 'sec_vps',
    'sp': 'sec_parties', 'sr': 'sec_resources', 'sti': 'sec_tiles',
    'so': 'sec_tools', 'sq': 'sec_requisites', 'sg': 'sec_global',
    'sm': 'sec_misc', 'stpl': 'sec_templates'
  };
  Object.keys(sectionMap).forEach(function(secId) {
    var el = document.getElementById(secId);
    if (!el) return;
    var btn = el.previousElementSibling;
    if (btn && btn.classList.contains('sb-sec-btn')) {
      var arr = btn.querySelector('.arr');
      btn.childNodes[0].textContent = t(sectionMap[secId]) + ' ';
      if (arr) btn.appendChild(arr);
    }
  });

  // Items fichier
  var fileItems = document.querySelectorAll('#sf .sb-item');
  if (fileItems[0]) fileItems[0].textContent = t('file_save');
  if (fileItems[1]) fileItems[1].textContent = t('file_open');
  // « Exporter projet » : repéré par son action (le 3e lien de la rubrique est « Importer une carte », qui recevait ce libellé par erreur).
  var exportItem = document.querySelector('#sf .sb-item[onclick^="clickSaveProject"]');
  if (exportItem) exportItem.textContent = t('file_export');

  // Items texte & outils
  var toolItems = document.querySelectorAll('#so .sb-item');
  var toolKeys = ['tool_textbox','tool_production','tool_effect','tool_line','tool_webimg','tool_localimg','tool_webfont'];
  toolItems.forEach(function(item, i) {
    if (toolKeys[i] && !item.id) item.textContent = t(toolKeys[i]);
    else if (item.id === 'sb-prod-btn') item.textContent = t('tool_production');
    else if (item.id === 'sb-effect-btn') item.textContent = t('tool_effect');
  });

  // Panneau calques
  var layerH2 = document.querySelector('#layer-panel h2');
  if (layerH2) layerH2.innerHTML = t('layers_title') + ' — <small style="color:var(--muted);font-size:9px;">' + t('layers_hint') + '</small>';
  var grpLabel = document.querySelector('label[for="groupmode"]');
  if (grpLabel) grpLabel.textContent = t('grp_mode');

  // Params — labels
  var paramLabelMap = {
    'inputx': 'pl_x', 'inputy': 'pl_y', 'inputwidth': 'pl_width', 'inputheight': 'pl_height',
    'lar': 'pl_ratio', 'inputangle': 'pl_angle', 'inputlen': 'pl_len',
    'inputalpha': 'pl_opacity', 'inputsx': 'pl_sx', 'inputsy': 'pl_sy',
    'inputswidth': 'pl_sw', 'inputsheight': 'pl_sh', 'slar': 'pl_ratio',
    'inputobg': 'pl_otherbg', 'inputobgSize': 'pl_thickness',
    'inputyob': 'pl_yellowob', 'inputyobSize': 'pl_thickness',
    'inputlockedHeight': 'pl_lockedh',
    'inputdata': 'pl_content', 'inputlineSpace': 'pl_linespace',
    'inputfont': 'pl_font', 'inputstyle': 'pl_style', 'inputweight': 'pl_weight',
    'inputjustify': 'pl_align', 'inputcolor': 'pl_color'
  };
  Object.keys(paramLabelMap).forEach(function(inputId) {
    var el = document.getElementById(inputId);
    if (!el) return;
    var pr = el.closest('.pr');
    if (!pr) return;
    var pl = pr.querySelector('.pl');
    if (pl) pl.textContent = t(paramLabelMap[inputId]);
  });

  // Sections params
  var ptMap = {'allall': 'pt_position', 'clipimages': 'pt_crop', 'alltext': 'pt_text', 'color': 'pt_color'};
  Object.keys(ptMap).forEach(function(divId) {
    var div = document.getElementById(divId);
    if (!div) return;
    var pt = div.querySelector('.pt');
    if (pt) pt.textContent = t(ptMap[divId]);
  });

  // Select options params
  var styleEl = document.getElementById('inputstyle');
  if (styleEl) {
    styleEl.options[0].text = t('style_normal');
    styleEl.options[1].text = t('style_italic');
  }
  var weightEl = document.getElementById('inputweight');
  if (weightEl) {
    weightEl.options[0].text = t('weight_normal');
    weightEl.options[1].text = t('weight_bold');
  }
  var justifyEl = document.getElementById('inputjustify');
  if (justifyEl) {
    justifyEl.options[0].text = t('align_center');
    justifyEl.options[1].text = t('align_left');
    justifyEl.options[2].text = t('align_right');
  }

  // Preset label + select placeholder
  var pbar = document.querySelector('.pbar label');
  if (pbar) pbar.textContent = t('preset_label');
  var presetsEl = document.getElementById('presets');
  if (presetsEl && presetsEl.options[0]) presetsEl.options[0].text = t('preset_select');

  // Chargement
  var loadLabel = document.querySelector('#loadprogress label');
  if (loadLabel) loadLabel.textContent = t('loading_label');

  // Modales
  var wimg = document.querySelector('#overlay .modal h3');
  if (wimg) wimg.textContent = t('modal_webimg_title');
  var wimgp = document.querySelector('#overlay .modal p');
  if (wimgp) wimgp.textContent = t('modal_webimg_url');
  var wimginput = document.getElementById('url2load');
  if (wimginput) wimginput.placeholder = t('modal_webimg_ph');
  var wfont = document.querySelector('#fontoverlay .modal h3');
  if (wfont) wfont.textContent = t('modal_font_title');
  var wfontp = document.querySelector('#fontoverlay .modal p');
  if (wfontp) wfontp.textContent = t('modal_font_url');
  var wfontinput = document.getElementById('fonturl2load');
  if (wfontinput) wfontinput.placeholder = t('modal_font_ph');

  // Boutons cancel/load des modales
  document.querySelectorAll('.btn-g').forEach(function(b) {
    if (b.getAttribute('onclick') && b.getAttribute('onclick').indexOf('closeOverlay') !== -1) {
      b.textContent = t('modal_cancel');
    }
  });
  document.querySelectorAll('.btn-p').forEach(function(b) {
    var oc = b.getAttribute('onclick') || '';
    if (oc.indexOf('loadWebImage') !== -1) b.textContent = t('modal_load');
    if (oc.indexOf('loadSpecifiedFont') !== -1) b.textContent = t('modal_load');
  });

  // Settings modale — éléments data-i18n
  document.querySelectorAll('[data-i18n]').forEach(function(el) {
    var key = el.getAttribute('data-i18n');
    var val = t(key);
    if (val && val !== key) {
      if (val.indexOf('<') !== -1) { el.innerHTML = val; } else { el.textContent = val; }
    }
  });

  // Filigrane
  document.querySelectorAll('#shortcuts-watermark [data-i18n]').forEach(function(el) {
    var key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  // Noms calques existants (auto-générés non modifiés)
  applyLangToLayers();

  // Textes par défaut des calques
  applyLangToDefaultTexts();

  // Labels blockList (noms icônes sidebar)
  applyLangToBlockList();

  // Presets labels
  applyLangToPresets();

  // Boutons GP/VP dynamiques
  applyLangToGPVPButtons();

  // Boutons verrou
  applyLangToLockIcons();

  // Liste templates sidebar
  updateTemplateList();
}

function applyLangToLayers() {
  // Calques dont le nom est généré automatiquement (non édités par l'utilisateur)
  var autoNames = {
    fr: { production: 'Production', effect: 'Boîte effet', line: 'Ligne', base: 'Base' },
    en: { production: 'Production', effect: 'Effect Box', line: 'Line', base: 'Base' }
  };
  var other = LANG === 'fr' ? 'en' : 'fr';
  var layerDivs = document.getElementsByClassName('divRec');
  for (var i = 0; i < layerDivs.length; i++) {
    var lid = layerDivs[i].id;
    var lyr = aLayers[lid];
    if (!lyr) continue;
    var nameEl = layerDivs[i].querySelector('input[type=text]');
    if (!nameEl) continue;
    var curName = nameEl.value;
    // Base
    if (lyr.type === 'base') { nameEl.value = t('layer_base'); continue; }
    // Production, effect, line
    var autoType = ['production','effect','line'];
    for (var at = 0; at < autoType.length; at++) {
      if (lyr.type === autoType[at]) {
        var frName = autoNames.fr[autoType[at]];
        var enName = autoNames.en[autoType[at]];
        if (curName === frName || curName === enName) {
          nameEl.value = t('layer_' + autoType[at]);
        }
      }
    }
    // Text: prefix
    if (lyr.type === 'text' && curName.indexOf('Text:') === 0) {
      var suffix = curName.slice(5);
      nameEl.value = t('layer_text') + suffix;
    }
    if (lyr.type === 'text' && curName.indexOf('Texte:') === 0) {
      var suffix2 = curName.slice(6);
      nameEl.value = t('layer_text') + suffix2;
    }
    // Web image
    if ((lyr.type === 'webFile') && (curName === 'Web image' || curName === 'Image web')) {
      nameEl.value = t('layer_web');
    }
    if (lyr.name) lyr.name = nameEl.value;
  }
}

function applyLangToDefaultTexts() {
  // Bascule les textes par défaut non modifiés par l'utilisateur
  var layerDivs = document.getElementsByClassName('divRec');
  for (var i = 0; i < layerDivs.length; i++) {
    var lyr = aLayers[layerDivs[i].id];
    if (!lyr || lyr.type !== 'text') continue;
    var data = lyr.data;
    if (!data) continue;
    // Card name
    if (DEFAULT_CARD_TEXTS.card_name.indexOf(data) !== -1) {
      lyr.data = t('default_card_name');
    }
    // Description
    if (DEFAULT_CARD_TEXTS.description.indexOf(data) !== -1) {
      lyr.data = t('default_description');
    }
    // Flavor
    if (DEFAULT_CARD_TEXTS.flavor.indexOf(data) !== -1) {
      lyr.data = t('default_flavor');
    }
    // Effect/action
    if (DEFAULT_CARD_TEXTS.effect_action.indexOf(data) !== -1) {
      lyr.data = t('default_effect_action');
    }
    // Replace
    if (DEFAULT_CARD_TEXTS.replace.indexOf(data) !== -1) {
      lyr.data = t('default_replace');
    }
  }
  // Mettre à jour le champ textarea si un calque est sélectionné
  if (selectedLayerId && aLayers[selectedLayerId] && aLayers[selectedLayerId].type === 'text') {
    var ta = document.getElementById('inputdata');
    if (ta) ta.value = aLayers[selectedLayerId].data;
  }
  drawProject();
}

function applyLangToBlockList() {
  // Les noms des boutons (fr, en) sont écrits dans les fiches du catalogue (js/catalogue.js).
  Object.keys(SUB_FOLDER_TITLES).forEach(function (k) {
    var fb = document.getElementById("sbfolder-" + k);
    if (fb) fb.getElementsByClassName("sb-folder-title")[0].innerText = _subFolderTitle(k);
    var sb = document.getElementById("sbsub-" + k); if (sb) sb.title = _subFolderTitle(k);
  });

  for (var idx = 0; idx < blockList.length; idx++) {
    var bl = blockList[idx];
    if (bl.hidden) continue;
    var newName = null;

    if (bl.fr !== undefined) newName = bl[LANG] !== undefined ? bl[LANG] : bl.fr;

    if (newName !== null) {
      bl.text = newName;
      var iconEl = document.getElementById('image' + idx);
      if (iconEl) {
        var lbl = iconEl.querySelector('span');
        if (lbl) lbl.textContent = newName;
      }
    }
  }
}

function applyLangToPresets() {
  // Mise à jour des labels dans blockDefaults
  var presetsMap = {
    fr: {
      'First Tag':'1er Badge', 'Second Tag':'2ème Badge', 'Third Tag':'3ème Badge',
      'Small Tag':'Petit Badge', 'First (Prel)':'1er (Pré)', 'Second (Prel)':'2ème (Pré)',
      'Third (Prel)':'3ème (Pré)', 'First (Corp)':'1er (Corp)', 'Second (Corp)':'2ème (Corp)',
      'Vertical Card':'Carte verticale', 'Horizontal Card':'Carte horizontale',
      'Card Cost':'Coût de carte', 'Card Name':'Nom de carte', 'Description':'Description',
      'Flavor Text':'Texte d\'ambiance', 'FAN MADE':'FAN MADE',
      'Standard':'Standard', 'Card':'Carte', 'TR':'NT', 'No Req':'Sans prérequis',
      'Max':'Max', 'Min':'Min', 'Standard tile':'Tuile standard',
      'Positive':'Positif', 'Negative':'Négatif', 'Positif':'Positif', 'Négatif':'Négatif',
      'Party':'Parti', 'MC':'M€', 'Arrow':'Action', 'Asterisk':'Astérisque', 'Slash':'Slash',
      'Chairman':'Président', 'Colon':'Deux-points', 'Delegate':'Délégué',
      'Effect (bg)':'Effet (fond)', 'Influence':'Influence', 'Party Leader':'Chef de parti',
      'Tag Holder 0':'Support badge 0', 'Tag Holder 1':'Support badge 1', 'Tag Holder 2':'Support badge 2',
      'Flavor 1 ligne':'Ambiance 1 ligne', 'Flavor 2 lignes':'Ambiance 2 lignes',
      'Flavor 1 ligne + PV':'Ambiance 1 ligne + PV', 'Flavor 2 lignes + PV':'Ambiance 2 lignes + PV',
      'Corps de carte (Oxygen)':'Corps carte (Oxygène)', 'Prérequis (Oxygen)':'Prérequis (Oxygène)',
      'Corps de carte (Temp)':'Corps carte (Temp)', 'Prérequis (Temp)':'Prérequis (Temp)',
      'Corps de carte (Venus)':'Corps carte (Vénus)', 'Prérequis (Venus)':'Prérequis (Vénus)',
      '1x height':'1x hauteur', '2x height':'2x hauteur', '1x width':'1x largeur',
      '1.5x width':'1.5x largeur', '2x width':'2x largeur', '2.5x width':'2.5x largeur', '3x width':'3x largeur'
    },
    en: {
      '1er Badge':'First Tag', '2ème Badge':'Second Tag', '3ème Badge':'Third Tag',
      'Petit Badge':'Small Tag', '1er (Pré)':'First (Prel)', '2ème (Pré)':'Second (Prel)',
      '3ème (Pré)':'Third (Prel)', '1er (Corp)':'First (Corp)', '2ème (Corp)':'Second (Corp)',
      'Carte verticale':'Vertical Card', 'Carte horizontale':'Horizontal Card',
      'Coût de carte':'Card Cost', 'Nom de carte':'Card Name',
      "Texte d'ambiance":"Flavor Text",
      'Sans prérequis':'No Req', 'Tuile standard':'Standard tile',
      'Positif':'Positive', 'Négatif':'Negative',
      'Parti':'Party', 'Action':'Arrow label', 'Astérisque':'Asterisk',
      'Président':'Chairman', 'Deux-points':'Colon', 'Délégué':'Delegate',
      'Effet (fond)':'Effect (bg)', 'Chef de parti':'Party Leader',
      'Support badge 0':'Tag Holder 0', 'Support badge 1':'Tag Holder 1', 'Support badge 2':'Tag Holder 2',
      'Ambiance 1 ligne':'Flavor 1 ligne', 'Ambiance 2 lignes':'Flavor 2 lignes',
      'Ambiance 1 ligne + PV':'Flavor 1 ligne + PV', 'Ambiance 2 lignes + PV':'Flavor 2 lignes + PV',
      'Corps carte (Oxygène)':'Card body (Oxygen)', 'Prérequis (Oxygène)':'Requirement (Oxygen)',
      'Corps carte (Temp)':'Card body (Temp)', 'Prérequis (Temp)':'Requirement (Temp)',
      'Corps carte (Vénus)':'Card body (Venus)', 'Prérequis (Vénus)':'Requirement (Venus)',
      '1x hauteur':'1x height', '2x hauteur':'2x height', '1x largeur':'1x width',
      '1.5x largeur':'1.5x width', '2x largeur':'2x width', '2.5x largeur':'2.5x width', '3x largeur':'3x width'
    }
  };
  // On ne traduit pas les labels dans blockDefaults dynamiquement (trop complexe),
  // on met à jour les options du select presets à l'affichage via selectLayer
}

function applyLangToGPVPButtons() {
  var gpDiv = document.getElementById('gp-mode-btns');
  if (gpDiv) {
    var btns = gpDiv.querySelectorAll('button');
    if (btns[0]) btns[0].innerText = t('btn_corps');
    if (btns[1]) btns[1].innerText = t('btn_prereq');
  }
  var vpDiv = document.getElementById('vp-mode-btns');
  if (vpDiv) {
    var vbtns = vpDiv.querySelectorAll('button');
    if (vbtns[0]) vbtns[0].innerText = t('btn_positif');
    if (vbtns[1]) vbtns[1].innerText = t('btn_negatif');
  }
}

function applyLangToLockIcons() {
  var locks = document.querySelectorAll('.layer-lock');
  locks.forEach(function(lk) {
    var divId = lk.parentNode.parentNode.id;
    if (aLayers[divId]) {
      lk.title = aLayers[divId].locked ? t('lock_lock') : t('lock_unlock');
    }
  });
}
