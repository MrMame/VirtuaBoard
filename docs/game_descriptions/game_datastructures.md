# Datenbank Struktur

Details und Regeln: siehe Interviews unter `docs/interviews/`.

## Charaktere

- Unique Identifier
- Name (Name des Charakters)
- Bild (Porträt)
- Beschreibung (Freitext, für Spieler sichtbar)
- Schlagwörter (Freie Begriffe, z.B. Held, Monster)
- Sichtbar (Ja/Nein, Freigabe für Spieler)
- Vorlage (Ja/Nein, z.B. "Goblin")

Attribute werden nicht am Charakter gespeichert, sie stammen aus den angelegten Karten.

## Angelegte Karten

- Charakter (Verweis auf den Charakter)
- Karte (Verweis auf die Karte)
- Anzahl (Wie oft die Karte angelegt ist)
- Anlegezeitpunkt

## Karten

- Unique Identifier
- Name (Name der Karte)
- Small_Picture (Kleines Symbol der Karte)
- Big_Picture (Bild das die gesamte Karte bedeckt)
- Beschreibung (Lesbarer Beschreibungstext für Menschen)
- Modifikator (Verändert existierendes Attribute eines Characters. Nicht existierende Attribute ignoriert der Modifikator)
- Attribute (Ersetzt existierende Attribut eines Characters vollständig durch den Kartenwert. Sollte der Charakter das Attribut nicht besitzen, erhält er es durch diese Karte)
- Schlagwörter (Freie Begriffe zum Suchen und Gruppieren)
- Grundkarte (Ja/Nein, wirkt vor allen anderen Karten, z.B. Rasse oder Klasse)
