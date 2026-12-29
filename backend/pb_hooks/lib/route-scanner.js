// Findet eigene Endpunkte im Quelltext einer Hook-Datei. Methode und Pfad müssen als fester Text in
// routerAdd stehen. Ohne PocketBase-Funktionen, damit die Datei auch in den Node-Tests läuft.

module.exports = { findRoutes };

const COMMENT_OR_TEXT =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`/g;
const ROUTE_START = /(?<![\w.$])routerAdd\s*\(/g;
const METHOD_AND_PATH =
  /^\s*(["'`])([A-Za-z]+)\1\s*,\s*(["'`])([^"'`$]+(?:\{\$\})?)\3/;
const AUTH_MIDDLEWARE =
  /\$apis\s*\.\s*(requireAuth|requireSuperuserAuth|requireSuperuserOrOwnerAuth)\s*\(/g;

// Liefert je Route { method, path, auth }.
// auth: null = ohne Anmeldung, sonst { accounts } mit den zugelassenen Konten, [] = jedes Konto
function findRoutes(source) {
  // Beide Fassungen sind gleich lang wie das Original, damit Positionen übereinstimmen.
  const code = source.replace(COMMENT_OR_TEXT, (match) =>
    match.startsWith("/") ? blank(match) : match,
  );
  const structure = source.replace(COMMENT_OR_TEXT, blank);

  const routes = [];
  for (const match of structure.matchAll(ROUTE_START)) {
    const start = match.index + match[0].length;
    const end = findClosingParenthesis(structure, start);
    const found = METHOD_AND_PATH.exec(code.slice(start, end));
    if (!found) continue;
    routes.push({
      method: found[2].toUpperCase(),
      path: found[4],
      auth: findAuth(code.slice(start, end), structure.slice(start, end)),
    });
  }
  return routes;
}

function findAuth(code, structure) {
  const match = [...structure.matchAll(AUTH_MIDDLEWARE)].at(-1);
  if (!match) return null;
  if (match[1] === "requireSuperuserAuth") return { accounts: ["_superusers"] };
  if (match[1] === "requireSuperuserOrOwnerAuth") {
    return { accounts: ["_superusers", "Eigentümer des Datensatzes"] };
  }
  const start = match.index + match[0].length;
  const args = code.slice(start, findClosingParenthesis(structure, start));
  return {
    accounts: [...args.matchAll(/(["'`])(.+?)\1/g)].map((text) => text[2]),
  };
}

// start liegt direkt hinter der öffnenden Klammer.
function findClosingParenthesis(structure, start) {
  let depth = 1;
  for (let index = start; index < structure.length; index++) {
    if (structure[index] === "(") depth++;
    if (structure[index] === ")") depth--;
    if (depth === 0) return index;
  }
  return structure.length;
}

function blank(text) {
  return text.replace(/[^\n]/g, " ");
}
