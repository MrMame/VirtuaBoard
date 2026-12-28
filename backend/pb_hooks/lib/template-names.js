// Vergibt Namen für Kopien von Vorlagen. Ohne PocketBase-Funktionen, damit die Datei auch in den
// Node-Tests läuft.

module.exports = { nextCopyName };

// Längere Zahlen gelten nicht als Nummer, sie ließen sich nicht mehr genau hochzählen.
const COPY_NUMBER = /^\d{1,9}$/;

// Liefert „<Vorlagenname> <Nummer>“, die Nummer ist um 1 höher als die höchste vergebene.
function nextCopyName(templateName, existingNames) {
  const prefix = `${templateName} `;
  const highest = existingNames
    .filter((name) => name.startsWith(prefix))
    .map((name) => name.slice(prefix.length))
    .filter((suffix) => COPY_NUMBER.test(suffix))
    .reduce((max, suffix) => Math.max(max, Number(suffix)), 0);
  return `${prefix}${highest + 1}`;
}
