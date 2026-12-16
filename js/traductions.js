// ============================================================
// TEXTES DE L'INTERFACE (français)
// ============================================================
// Le site est uniquement en français (l'anglais a été retiré à la demande de Julien, décembre 2026).
var WATERMARK_ON = localStorage.getItem('tm_watermark') === null ? false : localStorage.getItem('tm_watermark') === '1';
var TUTORIAL_DONE = localStorage.getItem('tm_tutorial_done') === '1';

var I18N = {
  fr: {
    // Écran de démarrage
    start_subtitle: "Crée tes propres cartes pour Terraforming Mars",
    start_load: "📦 Charger un fichier RAW",
    start_choose: "Choisir un type de carte",
    tpl_green_name: "Carte Verte", tpl_green_sub: "Standard",
    tpl_blue_name: "Carte Bleue", tpl_blue_sub: "Standard",
    tpl_red_name: "Carte Rouge", tpl_red_sub: "Standard",
    tpl_prelude_name: "Prélude", tpl_prelude_sub: "Horizontale",
    tpl_corp_name: "Corporation", tpl_corp_sub: "Horizontale",
    tuto_invite_text: "C'est votre première visite ! Voulez-vous faire un tour guidé de l'outil ?",
    tuto_invite_start: "🎓 Démarrer le tutoriel",
    tuto_invite_skip: "Passer",
    // Sidebar
    sb_subtitle: "Outil Fan Made",
    btn_undo: "↩ Annuler", btn_redo: "Refaire ↪",
    btn_new: "＋ Nouvelle carte",
    search_placeholder: "🔎 Rechercher un élément (océan, acier…)", search_none: "Aucun élément trouvé.", search_clear: "Effacer la recherche",
    sec_file: "Fichier", sec_tags: "Badges", sec_vps: "Points de victoire",
    sec_parties: "Partis", sec_extensions: "Extensions", sec_resources: "Ressources", sec_tiles: "Tuiles",
    sec_tools: "Textes", sec_requisites: "Prérequis",
    sec_global: "Paramètres globaux", sec_misc: "Divers", sec_templates: "Modèles",
    file_save: "🖼️ Export image", file_open: "📦 Charger un fichier RAW", file_export: "📦 Export RAW",
    tool_textbox: "🔤 Zone de texte", tool_production: "⬛ Boîte production",
    tool_effect: "✦ Boîte effet", tool_line: "— Ligne",
    tool_webimg: "🌐 Image web", tool_localimg: "📁 Image de l’ordinateur", tool_webfont: "🔡 Police web",
    // Panneau calques
    layers_title: "Calques",
    layers_hint: "Double-clic sur texte = éditer",
    group_mode: "Mode groupe",
    // Params
    pt_position: "Position & Taille",
    pl_x: "X", pl_y: "Y", pl_width: "Largeur", pl_height: "Hauteur",
    pl_ratio: "Ratio fixe", pl_angle: "Angle", pl_len: "Longueur",
    pt_crop: "Recadrage image",
    pl_opacity: "Opacité %", pl_sx: "Source X", pl_sy: "Source Y",
    pl_sw: "Source L", pl_sh: "Source H",
    pl_otherbg: "Fond autres", pl_yellowob: "Contour jaune", pl_thickness: "Épaisseur",
    pl_lockedh: "Figer hauteur",
    pt_text: "Texte",
    pl_content: "Contenu", pl_linespace: "Interligne", pl_font: "Police",
    pl_style: "Style", pl_weight: "Graisse", pl_align: "Alignement",
    style_normal: "Normal", style_italic: "Italique",
    weight_normal: "Normal", weight_bold: "Gras",
    align_center: "Centré", align_left: "Gauche", align_right: "Droite",
    pt_color: "Couleur", pl_color: "Couleur",
    preset_select: "Sélectionner…",
    preset_label: "Préréglage :",
    // Chargement
    loading_label: "Chargement :",
    // Modales
    modal_webimg_title: "Charger une image web",
    modal_webimg_url: "URL de l'image :",
    modal_webimg_ph: "https://exemple.com/image.png",
    modal_cancel: "Annuler", modal_load: "Charger",
    modal_font_title: "Charger une police web",
    modal_font_url: "URL Google Fonts :",
    modal_font_ph: "https://fonts.googleapis.com/css2?family=...",
    // Settings
    settings_title: "Paramètres",
    tab_params: "Paramètres", tab_help: "Aide", tab_tos: "Conditions",
    display_section: "Affichage",
    watermark_label: "Afficher les raccourcis en filigrane",
    tuto_section: "Tutoriel",
    tuto_reset_label: "Réactiver le tutoriel au prochain lancement",
    tuto_reset_btn: "Réactiver",
    layout_section: "Mise en page",
    layout_reset_label: "Réinitialiser la taille des sidebars",
    layout_reset_btn: "Réinitialiser",
    // Aide — raccourcis
    shortcuts_section: "Raccourcis clavier",
    sc_th_key: "Touche", sc_th_action: "Action",
    sc_undo: "Annuler", sc_redo: "Refaire",
    sc_key_del: "Suppr / Backspace", sc_del: "Supprimer calque",
    sc_move1: "Déplacer de 1px", sc_move25: "Déplacer de 25px",
    sc_resizev: "Redimensionner verticalement",
    sc_resizeh: "Redimensionner horizontalement",
    sc_group: "Ajouter/retirer du groupe",
    sc_key_dbl: "Double-clic", sc_edit: "Éditer un texte",
    // Guide
    guide_section: "Guide de démarrage rapide",
    guide_1: "<strong>Choisir un type de carte</strong> depuis l'écran d'accueil (bouton 🏠 Accueil).",
    guide_2: "<strong>Ajouter des éléments</strong> depuis la sidebar : badges, ressources, tuiles, textes…",
    guide_3: "<strong>Déplacer</strong> les éléments en cliquant-glissant sur le canvas.",
    guide_4: "<strong>Redimensionner</strong> avec les carrés oranges aux coins de l'élément sélectionné.",
    guide_5: "<strong>Ordonner les calques</strong> par glisser-déposer dans le panneau de droite.",
    guide_6: "<strong>Exporter</strong> via Fichier → « Export image » (CARTE_…png, 600 DPI) ou « Export RAW » (RAW_…png, projet modifiable). Toutes les cartes restent aussi dans 🗂️ Mes cartes.",
    // Conditions d'utilisation
    tos_fryx_title: "Règles FryxGames",
    tos_fryx_text: "Les cartes créées avec cet outil sont du <strong>contenu fan-made non officiel</strong>. Selon Jacob Fryxelius (FryxGames) : marquez toutes vos cartes \"Fan Made\", n'utilisez pas d'illustrations sous droits d'auteur sans permission, et ne commercialisez pas le contenu fan-made sous quelque forme que ce soit.",
    tos_gpl_title: "Licence de l'outil (GPL v3)",
    tos_gpl_text: "Cet outil est un logiciel libre sous licence <strong>GNU GPL v3</strong>. Vous êtes libre de l'utiliser, le modifier et le redistribuer, à condition que toute version modifiée reste sous GPL v3. <strong>Aucun usage commercial</strong> de l'outil lui-même n'est autorisé. Code source : <a href=\"https://github.com/julienzarate-create/tm_cardmaker\" target=\"_blank\">github.com/julienzarate-create/tm_cardmaker</a>",
    tos_assets_title: "Assets FryxGames",
    tos_assets_text: "Les noms, mécaniques, visuels et éléments graphiques du jeu Terraforming Mars sont la propriété de <strong>FryxGames / Asmodee</strong>. Cet outil n'est ni affilié ni endorsé par FryxGames.",
    tos_images_title: "Images tierces",
    tos_images_text: "Si vous importez des images depuis le web ou votre ordinateur, vous êtes <strong>seul responsable</strong> de vérifier que vous disposez des droits nécessaires pour les utiliser et les diffuser.",
    tos_share_title: "Partage des cartes",
    tos_share_text: "Lors du partage de vos créations, mentionnez toujours leur caractère <strong>fan-made et non officiel</strong> afin d'éviter toute confusion avec du contenu officiel FryxGames.",
    tos_warranty_title: "Aucune garantie",
    tos_warranty_text: "Cet outil est fourni <strong>\"tel quel\"</strong>, sans garantie de fonctionnement, conformément à la licence GPL v3. Les données non sauvegardées peuvent être perdues en cas de fermeture du navigateur.",
    tos_privacy_title: "Données personnelles",
    tos_privacy_text: "Cet outil fonctionne <strong>entièrement dans votre navigateur</strong>. Vos créations restent sur votre machine. Seule exception : la fonction facultative « Importer une carte » envoie l'image choisie à l'API d'Anthropic (Claude) avec votre propre clé API, qui reste stockée dans votre navigateur et n'est jamais incluse dans vos projets.",
    tos_attribution_title: "Attribution",
    tos_attribution_text: "Cet outil est basé sur le travail original de <strong>SliceOfBread</strong>. En cas de redistribution ou de fork, merci de mentionner cette attribution.",
    // Tutoriel
    tut_skip: "Passer", tut_next: "Suivant →", tut_finish: "Terminer",
    tut_of: "/",
    tut_steps: [
      { title: "La sidebar", text: "La sidebar à gauche contient tous les éléments disponibles. Vous pouvez <strong>agrandir ou rétrécir</strong> la sidebar en glissant son bord droit. Cliquez sur un <strong>onglet</strong> pour le déplier ou replier." },
      { title: "Ajouter des éléments", text: "<strong>Cliquez</strong> sur un badge, une tuile et un paramètre global pour les ajouter à la carte. Essayez d'en ajouter un de chaque type !", auto: true },
      { title: "Déplacer un élément", text: "Cliquez sur un élément du canvas et <strong>faites-le glisser</strong> pour le repositionner. Le tutoriel avancera automatiquement dès qu'un déplacement est détecté.", auto: true },
      { title: "Redimensionner un élément", text: "Utilisez les <strong>carrés oranges aux coins</strong> pour redimensionner l'élément sélectionné. Le tutoriel avancera dès qu'un redimensionnement est détecté.", auto: true },
      { title: "Panneau calques", text: "<strong>Glissez-déposez</strong> les calques de haut en bas pour les mettre en avant ou en arrière. Le panneau permet aussi d'ajuster finement la position et les dimensions.", auto: true },
      { title: "Illustration", text: "Dans la rubrique <strong>Illustration</strong>, cliquez sur <strong>Image de l’ordinateur</strong> pour poser une illustration (ou collez une image avec Ctrl + V).", auto: true },
      { title: "Prérequis", text: "Cliquez sur un prérequis (<strong>Min</strong> ou <strong>Max</strong>) pour l'ajouter à la carte.", auto: true },
      { title: "Ajuster le prérequis", text: "Vous pouvez ajuster librement la <strong>largeur</strong> du prérequis en faisant glisser ses bords directement sur la carte." },
      { title: "Fond autres", text: "Sélectionnez un calque qui le supporte, puis cliquez sur <strong>Fond autres</strong> dans le panneau de paramètres pour ajouter un contour coloré autour de lui.", auto: true },
      { title: "Raccourcis clavier", text: "Voici les raccourcis disponibles pendant le travail :<br><em>(Le filigrane dans le coin vous rappelle les raccourcis à tout moment.)</em>" }
    ],
    confirm_new: "Supprimer le travail actuel et recommencer ?",
    confirm_locked: "Ce calque est verrouillé. Supprimer quand même ?",
    confirm_done: "Cliquez quand c'est terminé.",
    confirm_resize: "Les données semblent sauvegardées à l'ancienne taille. Redimensionner automatiquement ?",
    alert_not_image: "Ce fichier n'est pas une image.",
    alert_load_error: "Erreur lors du chargement du fichier.",
    alert_project_error: "Erreur lors du chargement du projet : ",
    alert_local_files: "Fichiers locaux non rechargés. Vous devez le faire manuellement.",
    // Labels blockList (icônes sidebar)
    bl_arrow: "Action", bl_asterisk: "Astérisque", bl_slash: "Slash",
    bl_chairman: "Président", bl_delegate: "Délégué", bl_influence: "Influence",
    bl_party_leader: "Chef de parti", bl_tag_holder: "Support badge",
    bl_effect_bg: "Effet (fond)", bl_megacredit: "M€",
    bl_max_req: "Prérequis maximum", bl_min_req: "Prérequis minimum", bl_no_req: "Sans prérequis",
    bl_vp_bg: "Fond PV", bl_vp_neg: "-PV", bl_vp_nfor: "/ PV",
    // Presets labels
    pr_card_cost: "Coût de carte", pr_card_name: "Nom de carte",
    pr_description: "Description", pr_flavor: "Texte d'ambiance",
    pr_fan_made: "FAN MADE",
    pr_no_req: "Sans prérequis", pr_max: "Max", pr_min: "Min",
    pr_std_tile: "Tuile standard", pr_positif: "Positif", pr_negatif: "Négatif",
    pr_corps: "Corps de carte", pr_prerequis: "Prérequis",
    pr_flavor1: "Ambiance 1 ligne", pr_flavor2: "Ambiance 2 lignes",
    // Templates sidebar
    tpl_list: {
      green_normal: "🟢 Verte Standard", green_small_bottom: "🟢 Verte Petit bas",
      green_big_bottom: "🟢 Verte Grand bas", blue_normal: "🔵 Bleue Standard",
      blue_big_bottom: "🔵 Bleue Grand bas", blue_mid_top: "🔵 Bleue Haut moyen", blue_big_top: "🔵 Bleue Grand haut",
      red_normal: "🔴 Rouge Standard", red_small_bottom: "🔴 Rouge Petit bas",
      green_xl_text: "🟢 Verte Très grand texte", green_xl_art: "🟢 Verte Très grande image",
      blue_xl_top: "🔵 Bleue Grande zone d’actions", blue_xl_art: "🔵 Bleue Très grande image",
      red_xl_text: "🔴 Rouge Très grand texte", red_xl_art: "🔴 Rouge Très grande image",
      prelude: "💜 Prélude simple", prelude_effet: "💜 Prélude avec cadre EFFET", prelude_action: "💜 Prélude avec cadre ACTION",
      prelude_double: "💜 Prélude EFFET + ACTION", corporation: "🏢 Corporation avec EFFET", corporation_action: "🏢 Corporation avec ACTION",
      corporation_double: "🏢 Corporation EFFET + ACTION"
    },
    // Textes par défaut des calques (dans les templates)
    default_card_name: "NOM DE LA CARTE",
    // Point 34 (13 décembre) : le texte d'exemple est entre parenthèses, comme les textes d'effet.
    default_description: "(Description de carte. Plusieurs lignes et elles peuvent être beaucoup, beaucoup plus longues 'Interligne' contrôle l'espacement entre les lignes.)",
    default_flavor: "Texte d'ambiance !",
    default_effect_action: "Texte d'effet ou d'action !",
    default_replace: "Remplacez ce texte !",
    // Noms calques auto
    layer_text: "Texte:",
    layer_production: "Production",
    layer_effect: "Boîte effet",
    layer_line: "Ligne",
    layer_local: "Local:",
    layer_web: "Image web",
    layer_base: "Base",
    // Verrou
    lock_lock: "Verrouiller", lock_unlock: "Déverrouiller",
    // Mode groupe
    grp_mode: "Mode groupe",
    // Boutons GP/VP
    btn_corps: "Corps de carte", btn_prereq: "Prérequis",
    btn_positif: "Positif", btn_negatif: "Négatif",
  }
};

// Textes par défaut des cartes (pour détecter si modifié)
var DEFAULT_CARD_TEXTS = {
  // Textes par défaut, y compris les versions anglaises des anciens projets (reconnus et remplacés par le français).
  card_name:   ["CARD NAME", "NOM DE LA CARTE"],
  description: [
    "Card description\nMultiple lines\nand they can be much, much, much longer\n'V space' controls the spacing between lines",
    "Description de carte\nPlusieurs lignes\net elles peuvent être beaucoup, beaucoup plus longues\n'Interligne' contrôle l'espacement entre les lignes",
    "Card description. Multiple lines and they can be much, much, much longer 'V space' controls the spacing between lines",
    "Description de carte. Plusieurs lignes et elles peuvent être beaucoup, beaucoup plus longues 'Interligne' contrôle l'espacement entre les lignes",
    "(Description de carte. Plusieurs lignes et elles peuvent être beaucoup, beaucoup plus longues 'Interligne' contrôle l'espacement entre les lignes.)",
    // Lot B : textes d'attente des Préludes et des corporations encore vides.
    "(Effet immédiat du Prélude.)",
    "(Vous commencez avec … M€.)"
  ],
  flavor:      ["Flavor text!", "Texte d'ambiance !"],
  effect_action: ["Effect or Action text!", "Texte d'effet ou d'action !", "(Texte de l’effet.)", "(Texte de l’action.)"],
  replace:     ["Replace this text!", "Remplacez ce texte !"]
};

function t(key) {
  return I18N.fr[key] !== undefined ? I18N.fr[key] : key;
}
