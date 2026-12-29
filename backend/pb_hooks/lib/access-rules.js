// Ordnet Zugriffsregeln von PocketBase ein. Ohne PocketBase-Funktionen, damit die Datei auch in den
// Node-Tests läuft.

module.exports = { classifyRule };

const TOKENS = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|&&|\|\||[()])/;

// Liefert:
// "superuser"  nur Superuser
// "public"     offen für alle
// "restricted" ohne Anmeldung nur für Datensätze, die die Regel erfüllen
// "auth"       Anmeldung nötig
function classifyRule(rule) {
  if (rule === null) return "superuser";
  if (rule.trim() === "") return "public";
  const tokens = rule.split(TOKENS).filter((token) => token.trim() !== "");
  return isOpenAlternative(tokens) ? "restricted" : "auth";
}

// Die folgenden Funktionen verbrauchen tokens von vorn. Sie liefern, ob der Ausdruck ohne Anmeldung
// wahr sein kann. Vereinfachung: Jeder Vergleich mit @request.auth gilt dann als falsch.
function isOpenAlternative(tokens) {
  let isOpen = isOpenCombination(tokens);
  while (tokens[0] === "||") {
    tokens.shift();
    const isNextOpen = isOpenCombination(tokens);
    isOpen = isOpen || isNextOpen;
  }
  return isOpen;
}

function isOpenCombination(tokens) {
  let isOpen = isOpenOperand(tokens);
  while (tokens[0] === "&&") {
    tokens.shift();
    const isNextOpen = isOpenOperand(tokens);
    isOpen = isOpen && isNextOpen;
  }
  return isOpen;
}

function isOpenOperand(tokens) {
  if (tokens[0] === "(") {
    tokens.shift();
    const isOpen = isOpenAlternative(tokens);
    tokens.shift();
    return isOpen;
  }
  let isOpen = true;
  // Klammern innerhalb eines Vergleichs gehören zu Funktionen wie geoDistance(…).
  let depth = 0;
  while (tokens.length > 0) {
    if (depth === 0 && ["&&", "||", ")"].includes(tokens[0])) break;
    const token = tokens.shift();
    if (token === "(") depth++;
    if (token === ")") depth--;
    const isText = /^["']/.test(token);
    if (!isText && token.includes("@request.auth.")) isOpen = false;
  }
  return isOpen;
}
