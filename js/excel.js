// Points 533 et 552 (26 décembre 2026) : écrire et relire un classeur Excel (.xlsx) sans bibliothèque extérieure.
//  - TMExcel.classeur([{ nom, lignes: [[valeur, …], …], largeurs: [n, …] }]) → Blob. La première ligne de chaque feuille est l'en-tête (gras,
//    figée). Un nombre reste un nombre ; tout le reste est écrit en TEXTE (jamais une formule).
//  - TMExcel.lire(fichier) → Promise([{ nom, lignes: [[texte, …], …] }]) : les classeurs d'Excel, de LibreOffice, de Google Sheets ou d'une IA.
// Un .xlsx est un ZIP de fichiers XML : l'écriture reprend TMCartes.zip (js/mes-cartes.js).
// Fichier fermé : n'expose que TMExcel.
(function () {
  'use strict';
  var TAILLE_MAX = 60 * 1024 * 1024;   // un fichier décompressé plus gros n'est pas une série de cartes
  function xml(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colonne(i) { var s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }

  // ---------- Écriture ----------
  var TETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', FEUILLE = NS + 'spreadsheetml/2006/main', LIEN = NS + 'officeDocument/2006/relationships';
  function cellule(v, i, j) {
    var ref = colonne(j) + (i + 1), st = i ? '1' : '2';
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + st + '"><v>' + v + '</v></c>';
    return '<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + xml(v) + '</t></is></c>';
  }
  function feuille(f) {
    return TETE + '<worksheet xmlns="' + FEUILLE + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      (f.largeurs ? '<cols>' + f.largeurs.map(function (l, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + l + '" customWidth="1"/>'; }).join('') + '</cols>' : '') +
      '<sheetData>' + f.lignes.map(function (l, i) { return '<row r="' + (i + 1) + '">' + l.map(function (v, j) { return cellule(v, i, j); }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
  }
  function classeur(feuilles) {
    var enc = new TextEncoder(), F = [];
    function ajouter(nom, texte) { F.push({ nom: nom, octets: enc.encode(texte) }); }
    ajouter('[Content_Types].xml', TETE + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      feuilles.map(function (f, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>');
    ajouter('_rels/.rels', TETE + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + LIEN + '/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    // Nom de feuille : 31 caractères au plus, sans les signes qu'Excel refuse.
    ajouter('xl/workbook.xml', TETE + '<workbook xmlns="' + FEUILLE + '" xmlns:r="' + LIEN + '"><sheets>' + feuilles.map(function (f, i) { return '<sheet name="' + xml((String(f.nom).replace(/[\\/?*[\]:]/g, ' ').trim() || 'Feuille ' + (i + 1)).slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>');
    ajouter('xl/_rels/workbook.xml.rels', TETE + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + feuilles.map(function (f, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + LIEN + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (feuilles.length + 1) + '" Type="' + LIEN + '/styles" Target="styles.xml"/></Relationships>');
    ajouter('xl/styles.xml', TETE + '<styleSheet xmlns="' + FEUILLE + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3D9A4"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>' +
      '<cellXfs count="3"><xf/><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs></styleSheet>');
    feuilles.forEach(function (f, i) { ajouter('xl/worksheets/sheet' + (i + 1) + '.xml', feuille(f)); });
    return new Blob([TMCartes.zip(F)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ---------- Lecture ----------
  // Le ZIP : la table des fichiers est à la fin. → { nom: function → Promise(texte) }
  function ouvrirZip(o) {
    var v = new DataView(o.buffer, o.byteOffset, o.byteLength), fin = -1, L = {}, dec = new TextDecoder();
    for (var i = o.length - 22; i >= 0 && i > o.length - 65558; i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error('ce n’est pas un fichier Excel (.xlsx)');
    var n = v.getUint16(fin + 10, true), p = v.getUint32(fin + 16, true);
    for (var k = 0; k < n && v.getUint32(p, true) === 0x02014b50; k++) {
      var nl = v.getUint16(p + 28, true);
      L[dec.decode(o.subarray(p + 46, p + 46 + nl)).replace(/^\//, '')] = { mode: v.getUint16(p + 10, true), long: v.getUint32(p + 20, true), plein: v.getUint32(p + 24, true), pos: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return function (nom) {
      var f = L[nom]; if (!f) return Promise.resolve('');
      if (f.plein > TAILLE_MAX) return Promise.reject(new Error('fichier trop gros'));
      var d = f.pos + 30 + v.getUint16(f.pos + 26, true) + v.getUint16(f.pos + 28, true), brut = o.subarray(d, d + f.long);
      if (f.mode === 0) return Promise.resolve(dec.decode(brut));
      if (f.mode !== 8) return Promise.reject(new Error('compression inconnue'));
      return new window.Response(new Blob([brut]).stream().pipeThrough(new window.DecompressionStream('deflate-raw'))).text();
    };
  }
  function arbre(texte) { var d = new window.DOMParser().parseFromString(texte, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('fichier Excel abîmé'); return d; }
  function tous(n, nom) { return Array.prototype.slice.call(n.getElementsByTagNameNS('*', nom)); }
  // Texte d'une cellule ou d'une chaîne partagée : les morceaux « t », sans la prononciation (rPh).
  function texteDe(n) { return tous(n, 't').filter(function (t) { return t.parentNode.localName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); }
  function lireFeuille(texte, partage) {
    var lignes = [];
    tous(arbre(texte), 'row').forEach(function (r) {
      var l = [], j = 0;
      tous(r, 'c').forEach(function (c) {
        var ref = /^[A-Z]+/.exec(c.getAttribute('r') || ''), t = c.getAttribute('t'), v = tous(c, 'v')[0], x;
        if (ref) j = ref[0].split('').reduce(function (a, k) { return a * 26 + k.charCodeAt(0) - 64; }, 0) - 1;
        x = t === 'inlineStr' ? texteDe(c) : !v ? '' : t === 's' ? partage[Number(v.textContent)] || '' : v.textContent;
        while (l.length < j) l.push('');
        l[j++] = String(x);
      });
      if (l.some(function (x) { return x.trim(); })) lignes.push(l);
    });
    return lignes;
  }
  function lire(fichier) {
    return fichier.arrayBuffer().then(function (b) {
      var z = ouvrirZip(new Uint8Array(b));
      return Promise.all([z('xl/workbook.xml'), z('xl/_rels/workbook.xml.rels'), z('xl/sharedStrings.xml')]).then(function (x) {
        if (!x[0] || !x[1]) throw new Error('ce n’est pas un fichier Excel (.xlsx)');
        var cible = {}, partage = x[2] ? tous(arbre(x[2]), 'si').map(texteDe) : [];
        tous(arbre(x[1]), 'Relationship').forEach(function (r) { var c = r.getAttribute('Target') || ''; cible[r.getAttribute('Id')] = c.charAt(0) === '/' ? c.slice(1) : 'xl/' + c; });
        return Promise.all(tous(arbre(x[0]), 'sheet').map(function (s) {
          var id = s.getAttributeNS(LIEN, 'id') || s.getAttribute('r:id');
          return z(cible[id] || '').then(function (t) { return { nom: s.getAttribute('name') || '', lignes: t ? lireFeuille(t, partage) : [] }; });
        }));
      });
    });
  }
  window.TMExcel = { classeur: classeur, lire: lire };
})();
