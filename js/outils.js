"use strict";
// ============================================================
// OUTILS COMMUNS — petites fonctions utilisées par tous les fichiers (une seule copie de chacune)
// ============================================================
function $(id) { return document.getElementById(id); }
// Texte rendu inoffensif avant d'être inséré dans du HTML.
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
// Mémoire du navigateur (localStorage) sans jamais planter : lsSet(k, null) efface ; renvoie false si l'écriture échoue (mémoire pleine).
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
// Textes par défaut connus pour un rôle (« description », « flavor », « card_name », « effect_action »), en français et en anglais.
function knownTexts(key) {
  var out = [];
  ["fr", "en"].forEach(function (l) { if (I18N[l] && I18N[l]["default_" + key]) out.push(I18N[l]["default_" + key]); });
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
      return r;
    });
  }
};
