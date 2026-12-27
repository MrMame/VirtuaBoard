## Karten

Karten sind das Kenelement mit dem Charaktere aufgewertet werden können.

Jede Karte kann jedes Attribut eines Spielers ändern. Dazu erhält jede Karte eine
Liste von Modifikatoren. Ein Modifikator entspricht dem Namen einer beliebigen Eigenschaft eines
Charakters (z.b. Stärke +3, Geschwindigkeit -2, usw.)
Wird eine Karte an einen Charakter angelegt, verändert sie alle existierenden Attribute. Sollte der Name des
zu modifizierenden Attributes an dem Charakter nicht existieren, wird der modifikator ignoriert.

Eine Karte besteht aus folgenden EIngeschaften:

- Name (Name der Karte)
- Small_Picture (Kleines Symbol der Karte)
- Card_Front_Picture (Vorderseite, Bild bedeckt die gesamte Karte)
- Card_Back_Picture (Rückseite, Bild bedeckt die gesamte Karte)
- Beschreibung (Lesbarer Beschreibungstext für Menschen)
- Modifikator (Verändert existierendes Attribute eines Characters. Nicht existierende Attribute ignoriert der Modifikator)
- Attribute (Ersetzt existierende Attribut eines Characters vollständig durch den Kartenwert. Sollte der Charakter das Attribut nicht besitzen, erhält er es durch diese Karte)
- Kartentyp (Art der Karte, z.B. Item, Klasse oder Fähigkeit)
- Schlagwörter (Freie Begriffe zum Suchen und Gruppieren)
- Grundkarte (Ja/Nein. Kennzeichnet Karten wie Rasse oder Klasse, die die Grundwerte eines Charakters setzen)

### Reihenfolge der Wirkung

1. Attribute der Grundkarten
2. Attribute der übrigen Karten
3. Modifikatoren aller Karten, jeweils mal Anzahl der angelegten Exemplare

Setzen zwei Karten derselben Stufe dasselbe Attribut, gilt die zuletzt angelegte. Wird eine Karte abgelegt,
entfällt ihre Wirkung.

### Schaden

Schaden wird ebenfalls als Karte angelegt, z.B. "Wunde" (Leben -1). Die Höhe des Schadens ist die Anzahl
der angelegten Exemplare. Heilen verringert die Anzahl.

## Charaktere

In dem Spiel wird nicht zwischen Monster und Helden unterschieden. Alles sind Charaktere.

Jeder Charakter hat Attribute. Diese sind vollkommen flexibel und können durch die Karten Konfiguration komplett unterschiedlich ausfallen.

Ein Charakter hat keine eigenen Grundwerte. Alle Attribute stammen aus den angelegten Karten. Die Grundkarte
"Zwerg" setzt z.B. Stärke, Leben und Leben max.

Gleichartige Charaktere (z.B. fünf Goblins) werden aus einer Vorlage erstellt. Dabei werden der Charakter und
seine angelegten Karten kopiert.

Der Dungeonmaster gibt jeden Charakter einzeln für die Spieler frei.
