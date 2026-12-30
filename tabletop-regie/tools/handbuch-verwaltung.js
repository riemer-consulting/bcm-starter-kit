const fs=require('fs'), path=require('path'), e=require('../server/runEngine');
const root=path.join(__dirname,'..'), s=require('../data/scenario.verwaltung.json');
const out=[], w=(...x)=>out.push(...x), role=id=>s.roles.find(r=>r.id===id)?.funktion||id;
w('# Moderationshandbuch – Das Rathaus bleibt zu','', '**Fiktive Übungsannahmen nach niedersächsischem Modell.** Keine Rechtsberatung. Stand: technischer Entwicklungsstand; Prüfbericht und Pilotfreigabe gesondert beachten.','',
'## Vorbereitung und Zeit','',
'- 90 Minuten Zieldauer einschließlich eingeplantem Abschluss (9 Rollen, 16–18 Personen als Teams); zusätzlich mindestens 20 Minuten Debriefing und 10 Minuten Puffer im Termin reservieren. 45/60 Minuten sind Executive-Kurzformate; 120/180 Minuten vertiefen Fachrollen.',
'- 20 Sekunden Blitzmeldung je Funktionsbereich; die Moderation hält Entscheidungsfenster der Regie ein, pausiert bei Bedarf. Nicht jede Rolle muss zu jeder Karte sprechen.',
'- Zwei Bildschirme, nur Bühne teilen, lokale Instanz, Dienstkanäle im Spiel fiktiv; Testmodus mit lokaler SMTP-Senke verwenden. Sound abstimmen und Hinweis „Übung“ sichtbar machen.',
'- Besetzung festlegen, Rollenbriefings und Spielregeln versenden; vertrauliche Karten für Mailausfall ausdrucken. Rollen ohne Besetzung: Ersatzempfang ist keine gesetzliche Amtsvertretung; Moderation simuliert externe Mitwirkung.',
'- Vor Pilot Rechtsannahmen, Zuständigkeiten, Haushalts- und Vergabeverfahren, Personalvertretung und Datenschutz gegen die konkrete Verwaltung abgleichen. Keine echten Bürgerdaten.',
'','## Rollenbesetzung','');
for (const m of [45,60,90,120,180]) {
 const rec=e.recommendRoles(s,{targetMinutes:m});
 w('### '+m+' Minuten', ...rec.roleIds.map(id=>'- '+role(typeof id==='string'?id:id.id)), '');
}
w('## Begrüßung und Eröffnung','',s.moderationsleitfaden.begruessung,'',s.moderationsleitfaden.eroeffnungstext,'',...s.moderationsleitfaden.spielregeln.map(x=>'- '+x),'', '## 90-Minuten-Ablauf (Ausgewogen)','');
const ids=e.recommendRoles(s,{targetMinutes:90}).roleIds.map(x=>typeof x==='string'?x:x.id);
const p=e.buildAdaptiveSchedule(s,{targetMinutes:90,difficulty:'mittel',roleCount:e.recommendRoles(s,{targetMinutes:90}).groups.length,activeRoleIds:ids});
for(const event of p.schedule.filter(x=>x.type==='lagekarte')){
 const l=s.lagekarten.find(x=>x.id===event.id);w(`### ${event.minute.toFixed(1)} Min. – ${l.id} · ${l.titel}`,l.simZeit+' · '+l.text,'',...l.aufgabe.map(x=>'- '+x),'**Regie:** '+l.moderatorHinweis,'',...s.weichen.filter(x=>x.lagekarten.includes(l.id)).map(x=>'**Entscheidung '+x.id+':** '+x.frage),'');
}
w('## Entscheidungen (alle fünf)','');
s.weichen.forEach(x=>w('### '+x.id+' – '+x.frage,x.hinweis,'',...x.optionen.map(o=>'- **'+o.label+'** → '+o.wirkung),''));
w('## Überraschungen','');s.bonuskarten.forEach(x=>w('### '+x.id+' – '+x.titel,'Erst nach '+x.voraussetzung.join(', ')+(x.minDauer?' · ab '+x.minDauer+' Min.':''),x.text,'Regie: '+x.moderatorHinweis,''));
w('## Live-Gespräche','');s.lagekarten.filter(x=>x.gespraech).forEach(x=>w('### '+x.id+' – '+x.titel,x.sprechertext,...x.gespraech.nachfragen.map(a=>'- '+a),'Ende: '+x.gespraech.abschluss,''));
w('## Störungen und Abbruch','', '- Echte Notlage: sofort Pause, Ton aus, Übung ausdrücklich unterbrechen und örtlichen Anweisungen folgen.','- Mailausfall: vertraulich mündlich oder per Umschlag übergeben, nicht auf Bühne zeigen.','- Timer: Pause bei längeren Diskussionen; Zeitsprung erst nach dokumentierter Entscheidung; übersprungene Karten nur passend nachholen.','- Technikausfall: aus gedrucktem Ablauf fortsetzen, Entscheidungen notieren; Wiederanlauf der App prüfen.','- Keine offene Rechtsfrage durch freie Erfindung entscheiden; als Prüfauftrag mit verantwortlicher Stelle festhalten.','','## Abschluss und Debriefing','',s.nachspiel.einleitung,'', 'Die Modellrechnung bewertet nicht die Qualität der Entscheidung. Haushaltswirkung ist keine Deckungszusage. Nacharbeiten und Rechnung im Abschluss einzeln aufdecken; anschließend Debriefing.','',...s.moderationsleitfaden.debriefingFragen.map(x=>'- '+x),'','Bewertung 0/1/2: '+s.bewertungskriterien.join(', ')+'. Drei Maßnahmen mit Verantwortung, Priorität und Termin festhalten. Protokoll ohne Namen herunterladen. Urkunden nur an freigegebene Adressen senden.');
fs.writeFileSync(process.argv[2]||path.join(root,'docs/verwaltung-moderationshandbuch.md'),out.join('\n')+'\n');
