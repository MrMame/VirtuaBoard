# Git-Workflow

## Zielbranch bestimmen

Der Zielbranch ist der Branch, von dem Dev-Branches abzweigen und in den sie gemergt werden. Der erste
Treffer gilt:

1. `development`, lokal oder auf `origin`
2. der Standardbranch von `origin` (`git symbolic-ref --short refs/remotes/origin/HEAD`, ohne `origin/`)
3. `main`, sonst `master`

Trifft nichts zu, den Nutzer fragen. Unten steht `<ziel>` für diesen Branch. Gibt es kein `origin`,
entfallen die Schritte, die es brauchen.

## Dev-Branches in den Zielbranch mergen

- Nur auf ausdrücklichen Wunsch des Nutzers mergen und pushen.
- Immer als Squash-Merge, nie als Merge-Commit oder Fast-Forward: Jeder Merge ergibt genau einen
  Commit auf `<ziel>`. Das gilt auch für Pull Requests (`gh pr merge --squash`).
- Ablauf:
  1. Arbeitsverzeichnis muss sauber sein, `<ziel>` auf dem Stand von `origin`
     (`git pull --ff-only`).
  2. Ist `<ziel>` weiter als der Dev-Branch, zuerst `<ziel>` in den Dev-Branch mergen,
     Konflikte dort lösen und die Tests ausführen.
  3. Auf `<ziel>`: `git merge --squash <branch>`, danach `git commit`.
- Committext auf Deutsch: `FR-<id>: <was umgesetzt wurde>`, ohne Feature Request eine kurze
  Beschreibung. Im Body die umgesetzten Punkte und die Zeile `Branch: <branch>`. Nicht die
  automatisch erzeugte Liste der Einzelcommits übernehmen.

## Nach dem Merge

- Prüfen, dass `git diff <ziel> <branch>` leer ist. Dann den Nutzer fragen, ob der Branch lokal
  und auf `origin` gelöscht werden soll. Nie ohne Zustimmung löschen: Die Einzelcommits gibt es nur
  dort. Lokal ist `git branch -D` nötig, weil Git den Branch nach einem Squash nicht als gemergt
  erkennt.
- Auf einem gemergten Branch nicht weiterarbeiten, sonst drohen Konflikte. Weitere Arbeit am selben
  Feature Request beginnt auf einem neuen Branch von `<ziel>`; ist der alte Name noch belegt,
  mit Zusatz (`_dev_FR-<id>-<name>-2`).
