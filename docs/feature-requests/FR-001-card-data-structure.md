# Karten-Datenstruktur (`cards`)

- **Status:** offen
- **Priorität:** hoch
- **Reihenfolge:** 2
- **Erstellt:** 2026-12-25
- **Abhängig von:** nichts
- **Quelle:** [Karten-Interview](../interviews/karten-datenstruktur-2026-12-25-0049.md)

## Ziel

Karten sind das Kernelement des Spiels: Alle Werte eines Charakters stammen aus angelegten Karten.
Dafür braucht die Datenbank einen Katalog, in dem jede Karte eine wiederverwendbare Vorlage ist.

## Anforderungen

### Collection `cards`

| Feld            | Typ         | Inhalt                                         |
| --------------- | ----------- | ---------------------------------------------- |
| `id`            | automatisch | eindeutige Kennung                             |
| `name`          | Text        | Name der Karte (Pflicht, nicht eindeutig)      |
| `description`   | Text        | lesbare Beschreibung                           |
| `small_picture` | Datei       | kleines Symbol der Karte                       |
| `big_picture`   | Datei       | Bild, das die gesamte Karte bedeckt            |
| `tags`          | JSON        | freie Schlagwörter                             |
| `is_base`       | Ja/Nein     | Grundkarte wie Rasse oder Klasse, wirkt zuerst |
| `modifiers`     | JSON        | Liste, verändert vorhandene Attribute          |
| `attributes`    | JSON        | Liste, setzt Attribute oder legt sie neu an    |

Format von `modifiers`:

```json
[
  { "name": "Stärke", "op": "add", "value": 3 },
  { "name": "Geschwindigkeit", "op": "add", "value": -2 }
]
```

Format von `attributes`:

```json
[
  { "name": "Fliegen", "value": true },
  { "name": "Resistenzen", "value": ["Feuer", "Gift"] }
]
```

### Regeln

- Attributnamen sind freier Text, es gibt keine zentrale Attributliste.
- Werttypen in `attributes` sind Zahl, Text, Ja/Nein und Liste.
- Einzige Rechenart ist vorerst `add`. Das Feld `op` hält die Struktur erweiterbar.
- Nur der Dungeonmaster darf Karten anlegen, ändern und löschen, und nur er sieht den ganzen Katalog.
- Bilder sind über ihre direkte Adresse ohne Anmeldung abrufbar.

### Konto des Dungeonmasters

Entschieden am 2026-12-25:

- Der Dungeonmaster meldet sich über ein Konto in der Collection `users` an, nicht als Superuser.
  So braucht das Frontend keinen Vollzugriff auf die Datenbank.
- Die Selbstregistrierung ist gesperrt: Nur ein Superuser kann Konten in `users` anlegen, z. B. in
  der Admin-Oberfläche.
- Jedes Konto in `users` hat die Rechte des Dungeonmasters. Spieler erhalten kein Konto.

Die Leserechte der Spieler hängen von den Charakteren ab und folgen in
[FR-002-character-data-structure.md](FR-002-character-data-structure.md). Bis dahin haben Spieler keinen Zugriff.

## Akzeptanzkriterien

- [ ] Eine Migration in `backend/pb_migrations/` legt `cards` in einer leeren Datenbank an.
- [ ] Eine Karte nur mit `name` lässt sich speichern, eine ohne `name` wird abgelehnt.
- [ ] Zwei Karten dürfen denselben Namen haben.
- [ ] Ohne Anmeldung lassen sich Karten über die API weder lesen noch schreiben.
- [ ] Eine Migration sperrt die Selbstregistrierung: Ohne Superuser-Anmeldung lässt sich über die
      API kein Konto in `users` anlegen.
- [ ] Mit einem Konto aus `users` lassen sich Karten lesen, anlegen, ändern und löschen.
- [ ] Ein Kartenbild lässt sich ohne Anmeldung über seine direkte Adresse abrufen.

## Offene Punkte

- **Prüfung der JSON-Felder:** PocketBase prüft den Aufbau von `modifiers` und `attributes` nicht
  von selbst. Zu klären ist, ob ein Hook in `backend/pb_hooks/` fehlerhafte Einträge ablehnen soll.

## Nicht Teil dieses Requests

- Oberfläche zum Verwalten der Karten
- Im Interview verworfen: zentrale Collection für Attributnamen, eigene Collection für
  Karteneffekte, Felder für Kategorie und DM-Notiz
