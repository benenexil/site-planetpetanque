// Planète Pétanque — le fichier des équipes de la saison (Word .docx, s'ouvre aussi dans Google Docs).
// Un chapitre par équipe avec les licenciés qui l'ont cochée, puis les licenciés inscrits nulle part.
// Les licenciés : passés au bureau en « licence au club », ou pas encore vus mais qui l'ont annoncé au sondage
// (ceux-là sont « à valider »). Les équipes viennent de la réponse au sondage (en ligne ou papier).
// Le zip vient de fichier-comite.js (FichierComite.zip).
(function (racine) {
  var xml = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
  var tri = function (a, b) { return a.localeCompare(b, 'fr'); };
  var pluriel = function (n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); };

  // Le Championnat Open / Féminine se joue en deux équipes : son chapitre sépare les hommes (Open) des femmes (Féminine).
  var PAR_SEXE = { openfem: [['Open', false], ['Féminine', true]] };

  // membres : [{ nom: 'AIELLO Philippe', femme, equipes: [codes] ou null (pas de réponse), source: 'en_ligne'|'papier'|null, aValider }]
  // equipes : la liste [code, nom, abrégé] de sondage-equipes.js, dans l'ordre de l'écran.
  // Rend { equipes: [{ code, nom, joueurs: [noms], groupes?: [{ nom, joueurs }] }], nullePart: [{ nom, detail }], inscrits, total, aValider }.
  function chapitres(membres, equipes) {
    var nom = function (m) { return m.nom + (m.aValider ? ' (à valider)' : ''); };
    var avec = membres.filter(function (m) { return m.equipes && m.equipes.length; });
    var sans = membres.filter(function (m) { return !(m.equipes && m.equipes.length); });
    return {
      equipes: equipes.map(function (q) {
        var dedans = avec.filter(function (m) { return m.equipes.indexOf(q[0]) >= 0; });
        var chapitre = { code: q[0], nom: q[1], joueurs: dedans.map(nom).sort(tri) };
        if (PAR_SEXE[q[0]]) chapitre.groupes = PAR_SEXE[q[0]].map(function (g) {
          return { nom: g[0], joueurs: dedans.filter(function (m) { return !!m.femme === g[1]; }).map(nom).sort(tri) };
        });
        return chapitre;
      }),
      nullePart: sans.map(function (m) {
        return { nom: nom(m), detail: !m.equipes ? '' : m.source === 'papier' ? 'réponse papier : aucune équipe' : 'a répondu : aucune équipe' };
      }).sort(function (a, b) { return tri(a.nom, b.nom); }),
      inscrits: avec.length, total: membres.length,
      aValider: membres.filter(function (m) { return m.aValider; }).length,
    };
  }

  // ----- Le document Word -----
  var para = function (texte, style, liste) {
    return '<w:p>' + (style || liste ? '<w:pPr>' + (style ? '<w:pStyle w:val="' + style + '"/>' : '')
      + (liste ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '') + '</w:pPr>' : '')
      + '<w:r><w:t xml:space="preserve">' + xml(texte) + '</w:t></w:r></w:p>';
  };
  // entete : { titre, club, date (texte : « 6 décembre 2026 ») }.
  function corps(c, entete) {
    var p = [para(entete.titre, 'Title'), para(entete.club + ', situation au ' + entete.date + '.')];
    p.push(para('Sur ' + pluriel(c.total, 'licencié') + ' au club (passés au bureau ou ayant répondu au sondage), '
      + c.inscrits + ' ' + (c.inscrits > 1 ? 'sont inscrits' : 'est inscrit') + ' dans au moins une équipe et '
      + c.nullePart.length + ' nulle part. Un même licencié peut figurer dans plusieurs équipes.'));
    if (c.aValider) p.push(para('« À valider » : a répondu au sondage, mais n\'est pas encore passé au bureau.'));
    c.equipes.forEach(function (q) {
      p.push(para(q.nom + ' (' + q.joueurs.length + ')', 'Heading1'));
      var liste = function (joueurs) {
        if (!joueurs.length) p.push(para('Personne pour l\'instant.'));
        joueurs.forEach(function (n) { p.push(para(n, 'ListParagraph', true)); });
      };
      if (!q.groupes) return liste(q.joueurs);
      q.groupes.forEach(function (g) { p.push(para(g.nom + ' (' + g.joueurs.length + ')', 'Heading2')); liste(g.joueurs); });
    });
    p.push(para('Inscrits nulle part (' + c.nullePart.length + ')', 'Heading1'));
    var repondu = c.nullePart.filter(function (m) { return m.detail; }).length, muets = c.nullePart.length - repondu;
    if (!c.nullePart.length) p.push(para('Tous les licenciés sont inscrits dans au moins une équipe.'));
    else p.push(para([repondu ? pluriel(repondu, 'licencié') + ' ' + (repondu > 1 ? 'ont' : 'a') + ' répondu au sondage sans cocher d\'équipe' : '',
      muets ? pluriel(muets, 'licencié') + ' ' + (muets > 1 ? 'n\'ont' : 'n\'a') + ' pas répondu au sondage' : ''].filter(Boolean).join(' ; ') + '.'));
    c.nullePart.forEach(function (m) { p.push(para(m.nom + (m.detail ? ' (' + m.detail + ')' : ''), 'ListParagraph', true)); });
    return p.join('');
  }

  var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  var ENTETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  var STYLES = ENTETE + '<w:styles ' + W + '>'
    + '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault>'
    + '<w:pPrDefault><w:pPr><w:spacing w:after="120"/></w:pPr></w:pPrDefault></w:docDefaults>'
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'
    + '<w:pPr><w:spacing w:after="200"/></w:pPr><w:rPr><w:b/><w:sz w:val="40"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'
    + '<w:pPr><w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'
    + '<w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="25"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/>'
    + '<w:pPr><w:spacing w:after="0"/><w:ind w:left="720"/><w:contextualSpacing/></w:pPr></w:style>'
    + '</w:styles>';
  var NUMEROTATION = ENTETE + '<w:numbering ' + W + '>'
    + '<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/>'
    + '<w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>'
    + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>';

  function fichiersDocx(c, entete) {
    var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
    return [
      ['[Content_Types].xml', ENTETE + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        + '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
        + '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>'
        + '</Types>'],
      ['_rels/.rels', ENTETE + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="' + R + 'officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', ENTETE + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="' + R + 'styles" Target="styles.xml"/>'
        + '<Relationship Id="rId2" Type="' + R + 'numbering" Target="numbering.xml"/></Relationships>'],
      ['word/styles.xml', STYLES],
      ['word/numbering.xml', NUMEROTATION],
      ['word/document.xml', ENTETE + '<w:document ' + W + '><w:body>' + corps(c, entete)
        + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>'
        + '</w:body></w:document>'],
    ];
  }

  // Le fichier .docx complet, en octets. zip : FichierComite.zip.
  function docx(c, entete, zip) { return zip(fichiersDocx(c, entete)); }

  var api = { chapitres: chapitres, corps: corps, docx: docx };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.FichierEquipes = api;
})(this);
