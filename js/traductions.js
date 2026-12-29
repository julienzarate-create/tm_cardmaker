// ============================================================
// TEXTES DE L'INTERFACE (français)
// ============================================================
// Le site est uniquement en français (l'anglais a été retiré à la demande de Julien, décembre 2026).

var I18N = {
  fr: {
    // Écran de démarrage
    start_subtitle: "Outil fan made, non officiel",
    start_load: "📦 Charger un fichier RAW",
    start_choose: "Choisir un type de carte",
    tpl_green_name: "Carte Verte", tpl_green_sub: "Standard",
    tpl_blue_name: "Carte Bleue", tpl_blue_sub: "Standard",
    tpl_red_name: "Carte Rouge", tpl_red_sub: "Standard",
    tpl_prelude_name: "Prélude", tpl_prelude_sub: "Horizontale",
    tpl_corp_name: "Corporation", tpl_corp_sub: "Horizontale",
    // Sidebar
    sb_subtitle: "Outil Fan Made",
    btn_undo: "↩", btn_redo: "↪",   // point 144 (habillage 9) : petites icônes à droite du logo
    btn_new: "＋ Nouvelle carte",
    search_placeholder: "🔎 Rechercher un élément (océan, acier…)", search_none: "Aucun élément trouvé.", search_clear: "Effacer la recherche",
    sec_file: "Fichier", sec_tags: "Badges", sec_vps: "Points de victoire",
    sec_parties: "Partis", sec_extensions: "Extensions", sec_resources: "Ressources", sec_tiles: "Tuiles",
    sec_tools: "Textes", sec_requisites: "Prérequis",
    sec_global: "Paramètres globaux", sec_misc: "Divers", sec_templates: "Modèles",
    file_save: "Export image", file_open: "📦 Charger un fichier RAW", file_export: "Export RAW",
    tool_textbox: "🔤 Zone de texte", tool_production: "⬛ Boîte production",
    tool_effect: "✦ Boîte effet", tool_line: "— Ligne",
    tool_webimg: "🌐 Image web", tool_localimg: "📁 Image de l’ordinateur",
    // Panneau calques
    layers_title: "Calques",
    layers_hint: "Double-clic sur texte = éditer",
    // Params
    pt_position: "Position & Taille",
    pl_x: "X", pl_y: "Y", pl_width: "Largeur", pl_height: "Hauteur",
    pl_ratio: "Ratio fixe", pl_angle: "Angle", pl_len: "Longueur",
    pt_crop: "Recadrage image",
    pl_opacity: "Opacité %", pl_sx: "Source X", pl_sy: "Source Y",
    pl_sw: "Source L", pl_sh: "Source H",
    pl_otherbg: "Contour rouge", pl_yellowob: "Contour jaune", pl_thickness: "Épaisseur",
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
    // Settings
    settings_title: "Paramètres",
    tab_params: "Paramètres", tab_help: "Aide", tab_tos: "Conditions",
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
    tos_privacy_text: "Cet outil fonctionne <strong>entièrement dans votre navigateur</strong>. Sans compte, vos créations restent sur votre machine. La fonction facultative « Importer une carte » envoie l'image choisie à l'API d'Anthropic (Claude) avec votre propre clé API, qui n'est jamais incluse dans vos projets. Le compte est facultatif : si vous vous connectez, vos cartes, vos images et vos réglages sont aussi enregistrés sur votre compte (hébergé par Supabase en Irlande), lisible par vous seul ; votre clé API y est chiffrée.",
    tos_attribution_title: "Attribution",
    tos_attribution_text: "Cet outil est basé sur le travail original de <strong>SliceOfBread</strong>. En cas de redistribution ou de fork, merci de mentionner cette attribution.",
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
    // Point 33 (habillage 2) : petit mode d'emploi, entre parenthèses comme dans le jeu. Seulement la valeur de départ d'une
    // NOUVELLE carte : l'ancien texte reste reconnu ci-dessous (DEFAULT_CARD_TEXTS), donc les anciens RAW s'ouvrent pareil.
    default_description: "(Description de la carte : ajoute des icônes ici, le texte s'adapte tout seul)",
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
    "(Description de la carte : ajoute des icônes ici, le texte s'adapte tout seul)",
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
