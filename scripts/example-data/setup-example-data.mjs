// ========================================================================================
//  Beschreibung:
//
//  - Ablauf von setup-pocketbase-example-data.mjs: prüfen, nachfragen, sichern, löschen und
//    Beispieldaten anlegen. Adresse, Datenordner und Ein-/Ausgabe gibt der Aufrufer vor, damit
//    die Tests mit einer Wegwerf-Datenbank laufen.
//========================================================================================

import { confirm } from "./confirm.mjs";
import { importExampleData } from "./import-example-data.mjs";
import { loginSuperuser } from "./pocketbase-api.mjs";
import { connectPocketBase } from "./pocketbase-instance.mjs";

// Reihenfolge des Löschens: Verweise zuerst, danach das, worauf sie zeigen.
export const GAME_COLLECTIONS = [
  "character_cards",
  "character_catalogue",
  "character_pictures",
  "card_catalogue",
  "card_pictures",
  "card_equipment_areas",
  "card_types",
];
const PICTURE_COLLECTIONS = ["card_pictures", "character_pictures"];

// Liefert true, wenn die Beispieldaten angelegt wurden, und false bei Abbruch durch den Nutzer.
export async function setupExampleData({
  port,
  dataDir,
  binaryPath,
  env,
  input,
  output,
}) {
  const credentials = readSuperuser(env);
  const pocketBase = await connectPocketBase({ port, dataDir, binaryPath });
  try {
    const api = await loginSuperuser(pocketBase.url, credentials);
    await requireSvgSupport(api);

    const question = await describeDeletion(api, pocketBase.url);
    if (!(await confirm(question, { input, output }))) {
      output.write("Abgebrochen, es wurde nichts geändert.\n");
      return false;
    }

    const backup = await createBackup(api);
    output.write(`Sicherung angelegt: ${backup}\n`);
    // Vor dem Löschen: Ein ungültiges Passwort soll keine Daten kosten.
    output.write(`${await ensureDungeonMaster(api, env)}\n`);
    await replaceGameData(api, backup, output);
    return true;
  } finally {
    await pocketBase.stop();
  }
}

function readSuperuser(env) {
  const names = ["POCKETBASE_SUPERUSER_EMAIL", "POCKETBASE_SUPERUSER_PASSWORD"];
  const missing = names.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(
      `Nicht gesetzt: ${missing.join(", ")}\n` +
        "env.example nach .env kopieren und das Konto des Superusers eintragen.",
    );
  }
  const [identity, password] = names.map((name) => env[name]);
  return { identity, password };
}

// Eine Instanz, die vor der Migration gestartet wurde, lehnt die Bilder ab.
async function requireSvgSupport(api) {
  for (const name of PICTURE_COLLECTIONS) {
    const { fields } = await api.send("GET", `/api/collections/${name}`);
    const picture = fields.find((field) => field.name === "picture");
    if (!picture.mimeTypes.includes("image/svg+xml")) {
      throw new Error(
        `${name} erlaubt noch keine SVG-Bilder. PocketBase neu starten, damit es die ` +
          "neuen Migrationen einspielt, und das Skript erneut ausführen.",
      );
    }
  }
}

async function describeDeletion(api, url) {
  const lines = [];
  for (const name of GAME_COLLECTIONS) {
    lines.push(`  ${name}: ${await api.count(name)}`);
  }
  return (
    `PocketBase: ${url}\nVorhandene Datensätze:\n${lines.join("\n")}\n` +
    "Alle diese Daten werden gelöscht und durch Beispieldaten ersetzt.\n" +
    "Die Konten bleiben erhalten, vorher entsteht eine Sicherung.\n" +
    "Alles löschen? (ja/nein) "
  );
}

async function createBackup(api) {
  // Mit Millisekunden, damit zwei Sicherungen in derselben Sekunde verschiedene Namen haben.
  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 17);
  const name = `vor-beispieldaten-${timestamp}.zip`;
  try {
    await api.send("POST", "/api/backups", { name });
    const backups = await api.send("GET", "/api/backups");
    if (!backups.some(({ key }) => key === name)) {
      throw new Error(`${name} fehlt in der Liste der Sicherungen.`);
    }
  } catch (error) {
    throw new Error(
      `Die Sicherung ist fehlgeschlagen, es wurde nichts gelöscht. ${error.message}`,
      { cause: error },
    );
  }
  return name;
}

// Liefert eine Meldung für die Ausgabe.
async function ensureDungeonMaster(api, { DM_EMAIL, DM_PASSWORD }) {
  if (!DM_EMAIL || !DM_PASSWORD) {
    return "Kein Konto für den Dungeonmaster angelegt: DM_EMAIL oder DM_PASSWORD fehlt in .env.";
  }
  const filter = `email = ${JSON.stringify(DM_EMAIL)}`;
  if ((await api.count("users", filter)) > 0) {
    return `Konto des Dungeonmasters ist vorhanden und bleibt unverändert: ${DM_EMAIL}`;
  }
  try {
    await api.create("users", {
      email: DM_EMAIL,
      password: DM_PASSWORD,
      passwordConfirm: DM_PASSWORD,
    });
  } catch (error) {
    throw new Error(
      "Das Konto des Dungeonmasters ließ sich nicht anlegen, es wurde nichts gelöscht. " +
        `DM_EMAIL und DM_PASSWORD in .env prüfen. ${error.message}`,
      { cause: error },
    );
  }
  return `Konto des Dungeonmasters angelegt: ${DM_EMAIL}`;
}

async function replaceGameData(api, backup, output) {
  try {
    output.write("Lösche vorhandene Spieldaten ...\n");
    for (const name of GAME_COLLECTIONS) {
      await api.send("DELETE", `/api/collections/${name}/truncate`);
    }
    output.write("Lege Beispieldaten an ...\n");
    const { cards, characters } = await importExampleData(api);
    output.write(`Fertig: ${cards} Karten und ${characters} Charaktere.\n`);
  } catch (error) {
    throw new Error(
      `${error.message}\nDie Spieldaten sind unvollständig. ` +
        `Der vorherige Stand liegt in der Sicherung ${backup}, siehe README.md.`,
      { cause: error },
    );
  }
}
