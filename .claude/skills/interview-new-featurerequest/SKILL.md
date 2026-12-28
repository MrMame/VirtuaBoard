---
name: interview-new-featurerequest
description: 'Klärt ein neues Feature in einem Interview mit dem Nutzer und legt daraus auf Wunsch einen Feature Request in docs/feature-requests/ an. Verwenden, wenn der Nutzer ein Interview durchführen oder einen neuen Feature Request erstellen, anlegen oder ausarbeiten will, z. B. "/interview-new-featurerequest Würfelwürfe live anzeigen".'
argument-hint: <thema>
---

# Neuen Feature Request per Interview klären

Argumente: `$ARGUMENTS` — Thema des Interviews. Fehlt es, den Nutzer danach fragen.

## Vorbereitung

- `REQUIREMENTS.md` (falls vorhanden) und die zum Thema passenden fachlichen Dokumente unter `docs/` lesen, auch in `docs/interviews/`.
- Bestehende Requests in `docs/feature-requests/` und `done/` prüfen. Gibt es das Feature dort schon ganz oder teilweise, den Nutzer fragen, ob der bestehende Request ergänzt oder ein neuer angelegt werden soll.
- Widersprüche zu `REQUIREMENTS.md` oder anderen Requests im Interview ansprechen.

## Interview durchführen

- Fragen klar und präzise formulieren, um Missverständnisse zu vermeiden.
- Bei Unklarheiten Rückfragen stellen, bevor Annahmen getroffen werden.
- Den Kontext der bisherigen Kommunikation berücksichtigen, um Wiederholungen zu vermeiden.
- Alle relevanten Informationen bereitstellen, damit der Nutzer die Anfrage ohne zusätzliche Nachfragen beantworten kann.
- Annahmen und verworfene Alternativen festhalten, damit sie später nachvollziehbar sind.
- Auch klären: Problem und Ziel, Abgrenzung (was gehört nicht dazu), prüfbare Akzeptanzkriterien, Priorität, Reihenfolge und Abhängigkeiten zu anderen Requests.
- Ein Interview führt niemals zu Änderungen am Code oder an der Architektur. Es dient ausschließlich dazu, Informationen zu sammeln und zu klären.
- Am Ende des Interviews eine Zusammenfassung der wichtigsten Punkte samt Annahmen, verworfenen Alternativen und offenen Fragen erstellen und dem Nutzer zur Bestätigung vorlegen. Wenn bestätigt, nachfragen, ob daraus direkt ein Feature Request angelegt werden soll.

## Feature Request anlegen

Nur wenn der Nutzer zugestimmt hat:

- An die Regeln in `.claude/rules/feature-requests.md` halten (Vorlage, Ablageort, nächste ID).
- Annahmen, offene Fragen und verworfene Alternativen in die dafür vorgesehenen Abschnitte übernehmen. Als Quelle `Interview vom <YYYY-MM-DD>` eintragen.
- Verschiebt der neue Request die Reihenfolge anderer offener Requests, die Änderung vorschlagen und erst nach Zustimmung dort anpassen.

## Ohne Feature Request

Lehnt der Nutzer ab, anbieten, das bestätigte Ergebnis als `docs/interviews/<thema>-<YYYY-MM-DD-HHMM>.md` zu speichern, damit es nicht verloren geht. Ein späterer Request verlinkt diese Datei als Quelle.
