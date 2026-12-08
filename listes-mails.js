// Planète Pétanque — les listes d'e-mails du club (page Inscriptions, bouton « E-mails »).
// Une liste = des membres actifs choisis d'après la base ; on copie leurs adresses pour le champ Cci.
//   Tous      : tous les membres, sauf ceux qui ne renouvellent pas pour la saison
//   Licenciés : licenciés au club pour la saison
//   Adhérents : adhérents sans licence pour la saison
//   Bureau    : les membres du bureau
//   Vétérans  : parmi « Tous », 60 ans ou plus au 1er janvier de la saison
(function (racine) {
  var AGE_VETERAN = 60;
  var LISTES = [
    ['tous', 'Tous'], ['licence', 'Licenciés'], ['adherent', 'Adhérents'], ['bureau', 'Bureau'], ['veteran', 'Vétérans'],
  ];

  // 60 ans ou plus au 1er janvier de la saison : né au plus tard le 1er janvier (saison - 60).
  // Sans la date complète, l'année seule : sûr avant (saison - 60), exclu pour l'année limite (né le 1er janvier ?).
  function estVeteran(naissance, annee, saison) {
    var limite = saison - AGE_VETERAN;
    var d = String(naissance || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (d) return d[1] + '-' + d[2] + '-' + d[3] <= limite + '-01-01';
    return !!annee && Number(annee) < limite;
  }

  // membre : { formule: 'licence'|'adherent'|'ailleurs'|'non'|null, bureau: fonction|null, naissance: 'AAAA-MM-JJ', annee }
  function dansListe(code, m, saison) {
    var tous = m.formule !== 'non';
    if (code === 'tous') return tous;
    if (code === 'licence' || code === 'adherent') return m.formule === code;
    if (code === 'bureau') return !!m.bureau;
    if (code === 'veteran') return tous && estVeteran(m.naissance, m.annee, saison);
    return false;
  }

  // Les adresses d'une liste, sans doublon (une adresse familiale partagée ne reçoit qu'un message),
  // et les membres de la liste qui n'ont pas d'e-mail.
  function adresses(membres) {
    var vues = {}, emails = [], sansMail = [];
    membres.forEach(function (m) {
      var e = String(m.email || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { sansMail.push(m.nom); return; }
      var cle = e.toLowerCase();
      if (!vues[cle]) { vues[cle] = true; emails.push(e); }
    });
    return { emails: emails, sansMail: sansMail };
  }

  // Le fichier à importer dans Google Contacts (contacts.google.com > Importer) : un contact par membre avec e-mail,
  // ses listes en libellés (« Bruz - Licenciés »…). Dans Gmail, taper le libellé dans « Cci » remplit toute la liste.
  // membre : comme dansListe, plus { prenom, nom, email, telephone }. prefixe : « Bruz » (nom court du club).
  function csvContacts(membres, saison, prefixe) {
    var q = function (v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; };
    var lignes = [['First Name', 'Last Name', 'Labels', 'E-mail 1 - Value', 'Phone 1 - Value'].map(q).join(',')];
    membres.forEach(function (m) {
      var e = String(m.email || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return;
      var libelles = LISTES.filter(function (l) { return dansListe(l[0], m, saison); }).map(function (l) { return prefixe + ' - ' + l[1]; });
      if (!libelles.length) return;
      lignes.push([m.prenom, m.nom, libelles.concat('* myContacts').join(' ::: '), e, m.telephone].map(q).join(','));
    });
    return lignes.join('\r\n') + '\r\n';
  }

  var api = { LISTES: LISTES, AGE_VETERAN: AGE_VETERAN, estVeteran: estVeteran, dansListe: dansListe, adresses: adresses, csvContacts: csvContacts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.ListesMails = api;
})(this);
