VirtuaBoard ist eine App, die den Teilnehmern einer Tabletop-Runde Zugriff auf die wichtigen Spieldaten der Spielrunde gibt. Ein Dungeonmaster übernimmt die Rolle des Spielleiters.

- Die Mitspieler können über Tablets/Handys auf das Frontend zugreifen, um ihren Charakter und die der anderen Spieler einzusehen.
- Der Dungeonmaster besitzt ein erweitertes Frontend, um die gesamte Spielsession zu leiten.

Das genaue System (Charakterwerte, Regeln etc.) ist aktuell noch unbekannt.
Es handelt sich bei der App um eine Unterstützungs-App für Testspiele bei der Entwicklung eines eigenen Tabletop-Systems mit eigenen Regeln.

Die einzelnen Aspekte des Systems werden zusammen mit der App entwickelt und sind Teil des Softwareentwicklungsprozesses. Es kann daher sein, dass einzelne Systemmodule wieder entfernt werden. Von daher muss von Beginn an bei der Entwicklung auf ein modulares Softwaresystem geachtet werden, das leicht angepasst werden kann.

## Spielbeschreibung

- Die Spielbeschreibung kann unter 'docs/game_descriptions/game_description.md' gefunden werden.

## Echtzeit

- Änderungen werden sofort live an alle betroffenen Teilnehmer gesendet und dort angezeigt.

## Auslieferung

- Ein eigener Webserver liefert den Viewer der Spieler und das Dashboard des Dungeonmasters aus, nicht PocketBase.
- Frontend und Backend haben je einen eigenen Port: der Webserver des Frontends 8080 (änderbar), PocketBase 8090. Der Webserver liefert nur Dateien aus und leitet nichts weiter.
- PocketBase ist im Heimnetz direkt erreichbar, auch die Admin-Oberfläche. Das Frontend spricht PocketBase selbst an. Schutz bieten die Zugriffsregeln der Collections und das Passwort des Superusers.
- Die Teilnehmer öffnen nur die Adresse des Frontends. Kein Teilnehmer benutzt im Spiel die PocketBase-Seite. Der Dungeonmaster meldet sich im Dashboard an, die Admin-Oberfläche dient nur der Wartung.

## Sessions

- Es gibt genau eine Session.
- Laden und Speichern von Sessiondaten kann später hinzukommen (unbestätigt).

## Inhalte des Dungeonmasters

- Werden im Laufe der Systementwicklung festgelegt.

## Modulkonzept

- Spieldaten (z. B. Charakterwerte) werden über konfigurierbare Felder in PocketBase abgebildet.
- Die genauen Eigenschaften sind noch unbekannt.

## Rechte

- Spieler können alle Charaktereigenschaften, Werte und Gegenstände der anderen Spieler sehen.
- Bearbeitungsrechte hat nur der Dungeonmaster. Er weist den Spielern auch Schaden, Eigenschaften usw. zu.
- Spieler sehen nur Charaktere, die der Dungeonmaster freigegeben hat und die keine Vorlagen sind, sowie deren angelegte Karten. Den übrigen Kartenkatalog sieht nur der Dungeonmaster.

## Sicherheitsniveau

- VirtuaBoard wird nur in einer privaten Runde im lokalen Netzwerk verwendet. Die Teilnehmer sind IT-Laien.
- Die Sicherheitsanforderungen sind deshalb niedrig. Die Rechte müssen bei normaler Benutzung der App gelten, gezielte Angriffe mit selbst gebauten API-Anfragen müssen nicht abgewehrt werden.
- Bekannt und akzeptiert: Über API-Filter lassen sich Namen verborgener Charaktere erraten, wenn sie eine Karte oder ein Porträt mit einem sichtbaren Charakter teilen.

## Anmeldung

- Spieler müssen sich nicht authentifizieren. Jeder Spieler kann den Viewer in seinem Browser öffnen.
- Nur der Dungeonmaster meldet sich an, über PocketBase-Auth.
- Es gibt keine Zuordnung von Spieler zu Charakter: Im Viewer sieht jeder alle vom Dungeonmaster freigegebenen Charaktere.
