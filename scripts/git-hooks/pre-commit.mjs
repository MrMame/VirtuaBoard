// ========================================================================================
//  Beschreibung:
//
//  - Git pre-commit (husky): blockiert den Commit (Exit 1), wenn gestagte Dateien nicht
//    Prettier-formatiert sind oder Lint-Fehler bestehen. Prettier prüft den gestagten
//    Inhalt (Index), nicht die Working Copy – sonst lösen CRLF-Zeilenenden
//    (core.autocrlf) Fehlalarme aus. ESLint prüft die Working Copy.
//    Tests und Build laufen erst im pre-push, damit der Commit schnell bleibt.
//========================================================================================

import { execFileSync, spawnSync } from "node:child_process";
import * as prettier from "prettier";

await main();

async function main() {
  const unformatted = await findUnformatted(getStagedFiles());
  if (unformatted.length > 0) {
    console.error(
      `Commit blockiert – nicht Prettier-formatiert:\n${unformatted.join("\n")}`,
    );
    process.exit(1);
  }

  // Shell nötig: Node startet npm.cmd unter Windows nicht direkt.
  const lint = spawnSync("npm run lint", { shell: true, encoding: "utf8" });
  if (lint.status !== 0) {
    console.error(
      `Commit blockiert – npm run lint schlägt fehl:\n${lint.stdout}\n${lint.stderr}`,
    );
    process.exit(1);
  }
}

// -z: Dateinamen mit Umlauten unmaskiert und durch \0 getrennt ausgeben.
function getStagedFiles() {
  const args = ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"];
  return execFileSync("git", args, { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
}

async function findUnformatted(files) {
  const unformatted = [];
  for (const file of files) {
    const info = await prettier.getFileInfo(file, {
      ignorePath: [".gitignore", ".prettierignore"],
    });
    if (info.ignored || !info.inferredParser) continue;
    const options = (await prettier.resolveConfig(file)) ?? {};
    const source = execFileSync("git", ["show", `:${file}`], {
      encoding: "utf8",
    });
    if (!(await prettier.check(source, { ...options, filepath: file }))) {
      unformatted.push(file);
    }
  }
  return unformatted;
}
