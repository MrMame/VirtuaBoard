# Datenbank Struktur

Details und Regeln: siehe Interviews unter `docs/interviews/`.

## Charaktere

- Unique Identifier
- Name (Name des Charakters)
- Bild (Porträt)
- Beschreibung (Freitext, für Spieler sichtbar)
- Schlagwörter (Freie Begriffe, z.B. Held, Monster)
- Sichtbar (Ja/Nein, Freigabe für Spieler)
- Vorlage (Ja/Nein, z.B. "Goblin", technische Beschreibung: [character_templates.md](../../backend/docs/character_templates.md))

Attribute werden nicht am Charakter gespeichert, sie stammen aus den angelegten Karten.

## Angelegte Karten

- Charakter (Verweis auf den Charakter)
- Karte (Verweis auf die Karte)
- Bereich (Verweis auf den Kartenbereich, in dem die Karte liegt)
- Anzahl (Wie oft die Karte in diesem Bereich angelegt ist)
- Anlegezeitpunkt

## Kartenbereiche

Technische Beschreibung: [character_cards.md](../../backend/docs/character_cards.md)

- Unique Identifier
- Name (Name des Bereichs, eindeutig, z.B. Gürtel)
- Slots (Anzahl der Karten, die hineinpassen, 0 = unbegrenzt)
- Karten wirken (Ja/Nein, im Rucksack Nein)
- Erlaubter Kartentyp (leer = alle, beim Geldbeutel nur Gold)
- Reihenfolge (Reihenfolge der Anzeige)

## Karten

Technische Beschreibung: [card_catalogue.md](../../backend/docs/card_catalogue.md)

- Unique Identifier
- Name (Name der Karte)
- Small_Picture (Kleines Symbol der Karte)
- Card_Front_Picture (Vorderseite, Bild bedeckt die gesamte Karte)
- Card_Back_Picture (Rückseite, Bild bedeckt die gesamte Karte)
- Beschreibung (Lesbarer Beschreibungstext für Menschen)
- Modifikator (Verändert existierendes Attribute eines Characters. Nicht existierende Attribute ignoriert der Modifikator)
- Attribute (Ersetzt existierende Attribut eines Characters vollständig durch den Kartenwert. Sollte der Charakter das Attribut nicht besitzen, erhält er es durch diese Karte)
- Kartentyp (Verweis auf den Kartentyp, z.B. Item, Klasse, Fähigkeit oder Gold)
- Schlagwörter (Freie Begriffe zum Suchen und Gruppieren)
- Grundkarte (Ja/Nein, wirkt vor allen anderen Karten, z.B. Rasse oder Klasse)

## Kartentypen

- Unique Identifier
- Name (Name des Kartentyps, eindeutig)
