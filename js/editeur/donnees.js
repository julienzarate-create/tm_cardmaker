"use strict";
// ============================================================
// DONNÉES — blockDefaults (réglages prédéfinis), megaTemplates (modèles de carte)
// ============================================================
// La liste des éléments (blockList) est le catalogue : voir js/catalogue.js. Le numéro d'un élément (iNum) est sa place
// dans cette liste ; il ne vaut que pendant la session, les sauvegardes utilisent la clé ("dossier/image").
var blockList = CATALOGUE;
function N(cle) { var n = Catalogue.numero(cle); if (n < 0) throw new Error("Élément inconnu du catalogue : " + cle); return n; }

var hiddenImage = {};

var blockDefaults = {
  tags: [
    {label:"First Tag",    x:642, y:67, width:110, height:110},
    {label:"Second Tag",   x:531, y:67, width:110, height:110},
    {label:"Third Tag",    x:420, y:67, width:110, height:110},
    {label:"Small Tag",    x:413, y:400, width:82, height:82},
    {label:"Prérequis",    x:284, y:97,  width:82, height:82},
    {label:"First (Prel)", x:937, y:67, width:110, height:110},
    {label:"Second (Prel)",x:822, y:67, width:110, height:110},
    {label:"Third (Prel)", x:708, y:67, width:110, height:110},
    {label:"First (Corp)", x:937, y:90, width:110, height:110},
    {label:"Second (Corp)",x:822, y:90, width:110, height:110},
    {label:"Third (Corp)", x:708, y:90, width:110, height:110}
  ],
  templates: [
    {label:"Vertical Card",   x:0, y:0, width:826,  height:1126},
    {label:"Horizontal Card", x:0, y:0, width:1126, height:826}
  ],
  text: [
    {label:"Card Cost",    x:118, y:147,  height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", justify:"center"},
    {label:"Card Name",    x:413, y:221,  height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", justify:"center"},
    {label:"Prérequis",    x:253, y:133,  height:38, width:120, left:200, color:"#000000", font:"Prototype", style:"normal", weight:"normal", justify:"center"},
    {label:"Description",  height:27, lineSpace:4, color:"#000000", font:"Pagella", style:"normal", weight:"normal", justify:"center"},
    {label:"Flavor Text",  x:413, y:1037, height:26, lineSpace:4, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   justify:"center"},
    {label:"FAN MADE",     x:413, y:611,  height:24, color:"#24770d", font:"Prototype", style:"normal", weight:"normal", justify:"center"},
    {label:"PRELUDE",      data:"P R E L U D E",         x:563, y:99,  height:22, color:"#000000", font:"Prototype", style:"normal", weight:"normal", justify:"center"},
    {label:"CORPORATION",  data:"C O R P O R A T I O N", x:563, y:109, height:24, color:"#000000", font:"Prototype", style:"normal", weight:"normal", justify:"center"},
    {label:"EFFECT",       data:"E F F E C T",            x:800, y:333, height:22, color:"#000000", font:"Prototype", style:"normal", weight:"normal", justify:"center"}
  ],
  resources: [
    {label:"Standard", x:413, y:643, width:92,  height:92},
    {label:"Card",     x:413, y:643, width:88,  height:122},
    {label:"TR",       x:413, y:643, width:166, height:123},   // officiel 55×40 pour une ressource de 30 (point 18)
    {label:"Prérequis",x:276, y:87,  width:67,  height:67,  lockedRatio:true, obg:true, obgSize:5}
  ],
  VPs: [
    {label:"Standard", x:542, y:836, width:223, height:223},
    {label:"Negative", x:652, y:836, width:223, height:223}
  ],
  tiles: [
    {label:"Standard tile", height:142},
    {label:"Prérequis",     x:284, y:97,  width:80, height:80, obg:true, obgSize:6}
  ],
  requisites: [
    {label:"Max",    x:180, y:92, width:200, height:60},
    {label:"Min",    x:180, y:92, width:147, height:60},
    {label:"No Req", x:180, y:92, width:21,  height:60}
  ],
  // Presets globalparameters : "Corps de carte" et "Prérequis" pour chaque icône
  globalparameters: [
    {label:"Corps de carte (Oxygen)", x:413, y:643, width:141, height:141},
    {label:"Prérequis (Oxygen)",      x:252, y:90,  width:75,  height:75},
    {label:"Corps de carte (Temp)",   x:413, y:643, width:42,  height:141},
    {label:"Prérequis (Temp)",        x:285, y:84,  width:22,  height:75},
    {label:"Corps de carte (Venus)",  x:413, y:643, width:220, height:123},
    {label:"Prérequis (Venus)",       x:237, y:95,  width:79,  height:45}
  ],
  misc: [
    {label:"MC",          x:413, y:643, width:92,  height:92},
    {label:"Arrow",       x:413, y:429, width:116, height:55},
    {label:"Asterisk",    x:413, y:643, width:55,  height:55},
    {label:"Slash",       x:413, y:643, width:17,  height:69},   // session 2, point 16 : 75 % d'une ressource, trait fin
    {label:"Chairman",    x:413, y:643, width:77,  height:99},
    {label:"Colon",       x:413, y:643, width:11,  height:55},
    {label:"Delegate",    x:413, y:643, width:77,  height:99},
    {label:"Effect (bg)", x:631, y:307, width:346, height:36},
    {label:"Influence",   x:413, y:643, width:117, height:123},
    {label:"Party Leader",x:413, y:643, width:77,  height:99},
    {label:"Tag Holder 0",x:969, y:103, width:257, height:89},
    {label:"Tag Holder 1",x:898, y:103, width:257, height:89},
    {label:"Tag Holder 2",x:794, y:103, width:257, height:89},
    {label:"Tag Holder 3",x:678, y:103, width:452, height:89}
  ],
  parties: [{label:"Party", x:413, y:643, width:131, height:95}],   // point 296 : 70 % de 187 × 135
  production: [
    {label:"1x height",   height:143},
    {label:"2x height",   height:235},
    {label:"1x width",    width:143},
    {label:"1.5x width",  width:188},
    {label:"2x width",    width:235},
    {label:"2.5x width",  width:279},
    {label:"3x width",    width:325}
  ],
  line: [
    {label:"Flavor 1 ligne",  x:254, y:1012, width:2, angle:0, len:333},
    {label:"Flavor 2 lignes", x:254, y:986,  width:2, angle:0, len:333},
    {label:"Flavor 1 ligne + PV",  x:168, y:1012, width:2, angle:0, len:333},
    {label:"Flavor 2 lignes + PV", x:168, y:986,  width:2, angle:0, len:333}
  ]
};

// Point 189 (habillage 13, Julien 20 décembre) : titre des cartes verticales à Y = 221 (avant 218, et 214 avant le point 292)
// pour les nouvelles cartes ; une carte déjà
// enregistrée garde la position de son titre.
var megaTemplates = {
  green_normal: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/green_normal"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",        x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),   x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",    x:413, y:612,  width:150, height:24, color:"#24770d", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:110, y:770, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"), x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  green_big_bottom: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/green_big_bottom"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",        x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),   x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",    x:413, y:562,  width:150, height:24, color:"#24770d", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:110, y:770, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"), x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  green_small_bottom: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/green_small_bottom"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",        x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),   x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",    x:413, y:664,  width:150, height:24, color:"#24770d", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:110, y:770, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"), x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  blue_normal: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/blue_normal"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",              x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),         x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",          x:413, y:798,  width:150, height:24, color:"#0c5e84", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:100, y:860, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("misc/arrow"), x:355, y:265, width:116, height:55, params:"allimages allpreset"},
    {type:"text",  data:t("default_effect_action"), x:413, y:360, width:826, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"),      x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  blue_big_bottom: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/blue_big_bottom"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",              x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),         x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",          x:413, y:753,  width:150, height:24, color:"#0c5e84", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:100, y:860, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("misc/arrow"), x:355, y:265, width:116, height:55, params:"allimages allpreset"},
    {type:"text",  data:t("default_effect_action"), x:413, y:360, width:826, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"),      x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  blue_big_top: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/blue_big_top"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",              x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),         x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",          x:413, y:849,  width:150, height:24, color:"#0c5e84", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:100, y:891, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("misc/arrow"), x:355, y:265, width:116, height:55, params:"allimages allpreset"},
    {type:"text",  data:t("default_effect_action"), x:413, y:360, width:826, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"),      x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  red_normal: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/red_normal"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",        x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),   x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",    x:413, y:685,  width:150, height:24, color:"#c36a17", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:100, y:810, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"), x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  red_small_bottom: { layers: [
    {type:"base",  color:"#ffffff", height:1126, width:826, params:"color"},
    {type:"block", iNum:N("templates/red_small_bottom"), x:0,   y:0,   width:826, height:1126, params:"allimages"},
    {type:"text",  data:"10",        x:118, y:147,  width:100, height:66, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"block", iNum:N("requisites/normal"), x:180, y:92,  width:21,  height:60,  params:"allimages allpreset", locked:true},
    {type:"text",  data:t("default_card_name"),   x:413, y:221,  width:665, height:46, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true},
    {type:"text",  data:"FAN MADE",    x:413, y:718,  width:150, height:24, color:"#c36a17", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:100, y:810, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"line",  x:254, y:1012, width:2, angle:0, len:333, color:"#000000", params:"allangle alllen allpreset color", locked:true},
    {type:"text",  data:t("default_flavor"), x:413, y:1037, width:664, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset", locked:true}
  ]},
  prelude: { layers: [
    {type:"base",  color:"#ffffff", height:826, width:1126, params:"color"},
    {type:"block", iNum:N("templates/prelude"), x:0,   y:0,   width:1126, height:826, params:"allimages"},
    {type:"text",  data:t("default_card_name"),   x:563, y:219, width:826, height:48, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:"FAN MADE",    x:563, y:500, width:150, height:24, color:"#ce809f", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"},
    {type:"text",  data:"P R E L U D E", x:563, y:99, width:826, height:24, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_description"), x:110, y:560, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"text",  data:t("default_flavor"), x:563, y:723, width:600, height:27, color:"#000000", font:"Pagella", style:"italic",  weight:"bold",   lineSpace:4, justify:"center",  params:"allimages color alltext allpreset"}
  ]},
  // Lot B, point 62 : le cadre EFFET (ou ACTION) est UN calque « Boîte effet » qui dessine lui-même son bandeau bleu
  // et son titre en français ; on le déplace et on le redimensionne d'un bloc, son contenu suit.
  corporation: { layers: [
    {type:"base",   color:"#ffffff", height:826, width:1126, params:"color"},
    {type:"block", iNum:N("misc/corp_tag_holder"), x:969, y:103,  width:161,    height:89,  params:"allimages allpreset", locked:false, _appliedPreset:"Tag Holder 0"},
    {type:"block", iNum:N("templates/corporation"), x:0,   y:0,   width:1126,   height:826, params:"allimages"},
    {type:"effect", titre:"EFFET", x:596, y:236, width:430, height:300, params:"allimages allpreset"},
    {type:"text",   data:"FAN MADE",                x:563, y:139, width:150,  height:24, color:"#8c8c8c", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"},
    {type:"text",   data:"C O R P O R A T I O N",  x:563, y:109, width:826,  height:24, color:"#000000", font:"Prototype", style:"normal", weight:"normal", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"},
    {type:"text",   data:t("default_description"), x:110, y:560, width:550, height:27, color:"#000000", font:"Pagella", style:"normal", weight:"normal", lineSpace:4, justify:"left", params:"allimages color alltext allpreset"},
    {type:"text",   data:t("default_flavor"), x:563, y:723, width:600, height:27, color:"#000000", font:"Pagella", style:"italic", weight:"bold", lineSpace:4, justify:"center", params:"allimages color alltext allpreset"}
  ]}
};
// Lot B, points 61 et 62 : variantes des cartes horizontales = même cadre (templates/prelude ou templates/corporation),
// avec 0, 1 ou 2 cadres « Boîte effet » (EFFET / ACTION). La variante se lit sur la carte (cadres présents).
var HZ_PANELS = {
  prelude: [], prelude_effet: [{ titre: "EFFET", x: 586, y: 246, width: 440, height: 220 }],
  prelude_action: [{ titre: "ACTION", x: 586, y: 246, width: 440, height: 220 }],
  prelude_double: [{ titre: "EFFET", x: 470, y: 246, width: 274, height: 220 }, { titre: "ACTION", x: 752, y: 246, width: 274, height: 220 }],
  corporation: [{ titre: "EFFET", x: 596, y: 236, width: 430, height: 300 }],
  corporation_action: [{ titre: "ACTION", x: 596, y: 236, width: 430, height: 300 }],
  corporation_double: [{ titre: "EFFET", x: 596, y: 196, width: 430, height: 240 }, { titre: "ACTION", x: 596, y: 446, width: 430, height: 240 }]
};
function isHorizTpl(name) { return /^(prelude|corporation)/.test(String(name || "")); }
Object.keys(HZ_PANELS).forEach(function (v) {
  if (megaTemplates[v]) return;
  var fam = /^prelude/.test(v) ? "prelude" : "corporation";
  var out = [];
  megaTemplates[fam].layers.forEach(function (l) {
    if (l.type === "effect") return;
    out.push(JSON.parse(JSON.stringify(l)));
    if (l.type === "block" && l.iNum === N("templates/" + fam)) HZ_PANELS[v].forEach(function (p) { out.push({ type: "effect", titre: p.titre, x: p.x, y: p.y, width: p.width, height: p.height, params: "allimages allpreset" }); });
  });
  megaTemplates[v] = { layers: out };
});

// Session 6, points 206 et 207 : 6 modèles « extrêmes », copies d'un modèle d'origine dont la zone d'illustration
// (ou la zone d'actions) a grandi ou rétréci de d pixels. Les calques posés entre « de » et la ligne du texte
// d'ambiance descendent (ou montent) de d.
[["green_xl_art", "green_small_bottom", 60, 300], ["green_xl_text", "green_big_bottom", -67, 300], ["red_xl_art", "red_small_bottom", 57, 300],
 ["red_xl_text", "red_normal", -91, 300], ["blue_xl_top", "blue_big_top", 90, 280], ["blue_xl_art", "blue_normal", 68, 440],
 // Session 7, point 230 : bleue « Haut moyen » (zone d'actions de 190 px, entre la normale et « Grand haut »).
 ["blue_mid_top", "blue_normal", 16, 600]].forEach(function (m) {
  var base = megaTemplates[m[1]];
  megaTemplates[m[0]] = { layers: base.layers.map(function (l) {
    var c = JSON.parse(JSON.stringify(l));
    if (c.type === "block" && c.iNum === N("templates/" + m[1])) c.iNum = N("templates/" + m[0]);
    else if (c.y !== undefined && c.y > m[3] && c.y < 1000) c.y += m[2];
    return c;
  }) };
});


// ============================================================
// PLACEMENT AUTOMATIQUE DES PRESETS
// ============================================================
