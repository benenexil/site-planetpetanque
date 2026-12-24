// Planète Pétanque — le fichier des licences pour le comité (Excel .xlsx, s'ouvre aussi dans Google Sheets).
// Une ligne par licencié au club. Chaque information vient de sa réponse au sondage de la saison
// (la plus récente : le questionnaire part de la fiche et le membre l'a corrigé), à défaut de sa fiche.
// Toutes les cellules sont du texte : Excel ne mange pas le 0 d'une licence ou d'un téléphone,
// et ne transforme pas les dates (un CSV l'y laissait deviner, avec des « ="0351…" » et des dates à l'américaine).
(function (racine) {
  var COLONNES = ['Nom', 'Prénom', 'Sexe', 'Date de naissance', 'Lieu de naissance', 'N° de licence',
    'Adresse', 'Code postal', 'Ville', 'Téléphone', 'E-mail', 'Nouvelle licence'];
  var LARGEURS = [18, 16, 8, 12, 26, 12, 34, 9, 24, 12, 30, 10];

  var rempli = function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; };
  var premier = function () { for (var i = 0; i < arguments.length; i++) if (rempli(arguments[i])) return String(arguments[i]).trim(); return ''; };
  // Numéro de licence sur 8 chiffres : « 3512039 » devient « 03512039 ».
  var lic8 = function (n) { var x = String(n || '').replace(/\s/g, ''); return /^\d{1,7}$/.test(x) ? ('00000000' + x).slice(-8) : x; };
  // AAAA-MM-JJ -> JJ/MM/AAAA.
  var dateFr = function (d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  var sexe = function (s) { s = String(s || '').toUpperCase(); return s === 'F' ? 'Femme' : s === 'H' || s === 'M' ? 'Homme' : ''; };
  // Téléphone sans espaces, points ni tirets : « 06 12 34 56 78 » devient « 0612345678 ».
  var tel = function (t) { return String(t || '').replace(/[\s.\-\/]/g, ''); };

  // membre : { joueur: { nom, prenom, sexe, licence_numero }, fiche: coordonnees_adherents, naissance: 'AAAA-MM-JJ', reponses: sondage }
  function ligne(membre) {
    var j = membre.joueur || {}, f = membre.fiche || {}, c = (membre.reponses && membre.reponses.coordonnees) || {};
    var licence = lic8(premier(j.licence_numero, c.lic));
    // Tout en majuscules pour le comité, sauf l'e-mail (une adresse en majuscules se lit mal et se recopie mal).
    var maj = function (v, i) { return i === 10 ? v : String(v).toUpperCase(); };
    return [
      premier(c.nom, j.nom), premier(c.prenom, j.prenom), sexe(premier(c.sexe, j.sexe)),
      dateFr(premier(c.naiss, membre.naissance)), premier(c.lieu, f.lieu_naissance), licence,
      premier(c.adr, f.adresse), premier(c.cp, f.code_postal), premier(c.ville, f.ville),
      tel(premier(c.tel, f.telephone)), premier(c.mail, f.email), licence ? 'non' : 'oui',
    ].map(maj);
  }
  // En-tête puis une ligne par membre, par ordre alphabétique.
  function lignes(membres) {
    return [COLONNES].concat(membres.map(ligne).sort(function (a, b) { return (a[0] + ' ' + a[1]).localeCompare(b[0] + ' ' + b[1], 'fr'); }));
  }

  // ----- Écrire un .xlsx : quelques fichiers XML dans un zip (sans compression) -----
  var xml = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
  var colonne = function (i) { var s = ''; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
  // Un nombre reste un nombre (il s'additionne dans le tableur) ; tout le reste est du texte.
  function feuille(tableau, largeurs) {
    var cols = largeurs.map(function (l, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + l + '" customWidth="1"/>'; }).join('');
    var rows = tableau.map(function (l, r) {
      return '<row r="' + (r + 1) + '">' + l.map(function (v, c) {
        if (typeof v === 'number') return '<c r="' + colonne(c) + (r + 1) + '" s="0"><v>' + v + '</v></c>';
        // Style 1 : en-tête en gras ; style 2 : texte (format « @ »), pour que la cellule reste du texte si on la retape.
        return '<c r="' + colonne(c) + (r + 1) + '" t="inlineStr" s="' + (r === 0 ? 1 : 2) + '"><is><t xml:space="preserve">' + xml(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      + '<cols>' + cols + '</cols><sheetData>' + rows + '</sheetData>'
      + '<autoFilter ref="A1:' + colonne(largeurs.length - 1) + tableau.length + '"/></worksheet>';
  }
  function fichiersXlsx(tableau, nomFeuille, largeurs) {
    var entete = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return [
      ['[Content_Types].xml', entete + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        + '</Types>'],
      ['_rels/.rels', entete + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        + '</Relationships>'],
      ['xl/workbook.xml', entete + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        + '<sheets><sheet name="' + xml(nomFeuille).slice(0, 31) + '" sheetId="1" r:id="rId1"/></sheets>'
        + '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\'' + xml(nomFeuille).slice(0, 31) + '\'!$A$1:$' + colonne(largeurs.length - 1) + '$' + tableau.length + '</definedName></definedNames>'
        + '</workbook>'],
      ['xl/_rels/workbook.xml.rels', entete + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        + '</Relationships>'],
      ['xl/styles.xml', entete + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
        + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
        + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        + '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        + '<xf numFmtId="49" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/>'
        + '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
        + '</styleSheet>'],
      ['xl/worksheets/sheet1.xml', feuille(tableau, largeurs)],
    ];
  }

  // Un zip « stocké » (sans compression) : en-têtes locaux, répertoire central, fin de répertoire.
  var TABLE_CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(octets) { var c = 0xFFFFFFFF; for (var i = 0; i < octets.length; i++) c = TABLE_CRC[(c ^ octets[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(t) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(t);
    var s = unescape(encodeURIComponent(t)), o = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o;
  }
  function zip(fichiers) {
    var morceaux = [], central = [], position = 0;
    var mot = function (v) { return [v & 0xFF, (v >>> 8) & 0xFF]; };
    var long = function (v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; };
    fichiers.forEach(function (f) {
      var nom = utf8(f[0]), donnees = utf8(f[1]), crc = crc32(donnees);
      // Version 20, drapeau 0x0800 (noms en UTF-8), méthode 0 (stocké), date et heure fixes.
      var commun = [].concat(mot(20), mot(0x0800), mot(0), mot(0), mot(0x21), long(crc), long(donnees.length), long(donnees.length), mot(nom.length), mot(0));
      var local = new Uint8Array([].concat(long(0x04034B50), commun));
      morceaux.push(local, nom, donnees);
      central.push(new Uint8Array([].concat(long(0x02014B50), mot(20), commun, mot(0), mot(0), mot(0), long(0), long(position))), nom);
      position += local.length + nom.length + donnees.length;
    });
    var tailleCentral = central.reduce(function (t, m) { return t + m.length; }, 0);
    var fin = new Uint8Array([].concat(long(0x06054B50), mot(0), mot(0), mot(fichiers.length), mot(fichiers.length), long(tailleCentral), long(position), mot(0)));
    var tout = morceaux.concat(central, [fin]), total = tout.reduce(function (t, m) { return t + m.length; }, 0), sortie = new Uint8Array(total), i = 0;
    tout.forEach(function (m) { sortie.set(m, i); i += m.length; });
    return sortie;
  }
  // Le fichier .xlsx complet, en octets.
  function xlsx(membres, nomFeuille) { return classeur(lignes(membres), nomFeuille || 'Licences', LARGEURS); }
  // N'importe quel tableau (en-tête compris) en .xlsx ; sert aussi à la liste des membres (liste-membres.js).
  function classeur(tableau, nomFeuille, largeurs) { return zip(fichiersXlsx(tableau, nomFeuille, largeurs)); }

  var api = { COLONNES: COLONNES, ligne: ligne, lignes: lignes, xlsx: xlsx, classeur: classeur, zip: zip, crc32: crc32 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.FichierComite = api;
})(this);
