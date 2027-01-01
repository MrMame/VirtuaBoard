// ========================================================================================
//  Beschreibung:
//
//  - Werkzeug des Skills „create-component-map“ für Angular-Projekte. Ändert nichts.
//
//    node check-map.mjs scan [quellordner]   Bestandsaufnahme des Codes als JSON
//    node check-map.mjs [karte.html …]       Karten mit dem Code vergleichen, ohne Angabe alle
//                                            docs/architecture/*-component-map.html
//
//  - Nutzt nur Node-Bordmittel, damit der Skill-Ordner kopiert ohne Einrichtung läuft. Der Code
//    wird deshalb mit Textmustern gelesen, nicht mit dem TypeScript-Compiler.
//  - Exit-Code: 0 = stimmt überein, 1 = Abweichungen, 2 = Prüfung nicht möglich.
// ========================================================================================

import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const MAP_FOLDER = join("docs", "architecture");
const MAP_SUFFIX = "-component-map.html";
const IGNORED_FOLDERS = new Set(["node_modules", "dist", "coverage"]);

// Node löst Verknüpfungen in import.meta.url auf, in argv nicht.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  process.exitCode = main(process.argv.slice(2), process.cwd());
}

function main(args, projectFolder) {
  try {
    if (args[0] === "scan") {
      const result = scanProject(projectFolder, args[1]);
      console.log(JSON.stringify(result, null, 2));
      return 0;
    }
    return checkMaps(args, projectFolder);
  } catch (error) {
    console.error(`Prüfung nicht möglich: ${error.message}`);
    return 2;
  }
}

function checkMaps(args, projectFolder) {
  const maps = args.length > 0 ? args : findMaps(projectFolder);
  if (maps.length === 0) throw new Error(`keine Karten in ${MAP_FOLDER}`);
  let failed = false;
  for (const map of maps) {
    const problems = checkMap(resolve(projectFolder, map));
    failed ||= problems.length > 0;
    console.log(basename(map));
    if (problems.length === 0) console.log("  ✓ stimmt mit dem Code überein");
    for (const problem of problems) console.log(`  ✗ ${problem}`);
  }
  return failed ? 1 : 0;
}

// ---------------------------------------------------------------- Bestandsaufnahme

export function scanProject(projectFolder, sourceFolder) {
  const folders = sourceFolder
    ? [resolve(projectFolder, sourceFolder)]
    : findSourceFolders(projectFolder);
  if (folders.length === 0) {
    throw new Error(
      "keine angular.json gefunden, bitte den Quellordner angeben",
    );
  }
  return {
    maps: findMaps(projectFolder).map(toSlashes),
    apps: folders.map((folder) => ({
      sourceFolder: toSlashes(relative(projectFolder, folder)),
      ...describeCode(readCode(folder)),
    })),
  };
}

function describeCode(code) {
  return {
    root: code.root,
    pages: code.pages,
    components: code.components.map((entry) => ({
      name: entry.name,
      file: entry.file,
      template: entry.template,
      selector: entry.selector,
      inputs: entry.inputs,
      outputs: entry.outputs,
      injects: entry.injects,
      usedBy: componentUsers(code, entry.name),
    })),
    services: code.services.map((entry) => ({
      name: entry.name,
      file: entry.file,
      injects: entry.injects,
      usedBy: serviceUsers(code, entry.name),
    })),
  };
}

function findMaps(projectFolder) {
  const folder = join(projectFolder, MAP_FOLDER);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(MAP_SUFFIX))
    .map((name) => join(MAP_FOLDER, name));
}

function findSourceFolders(projectFolder) {
  return listFiles(projectFolder)
    .filter((file) => basename(file) === "angular.json")
    .flatMap((file) => {
      const { projects = {} } = JSON.parse(readFileSync(file, "utf8"));
      return Object.values(projects)
        .filter((project) => project.projectType !== "library")
        .map((project) =>
          resolve(
            dirname(file),
            project.sourceRoot ?? join(project.root ?? "", "src"),
          ),
        );
    });
}

function listFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isFile()) return [path];
    const skipped =
      !entry.isDirectory() ||
      entry.name.startsWith(".") ||
      IGNORED_FOLDERS.has(entry.name);
    return skipped ? [] : listFiles(path);
  });
}

// ---------------------------------------------------------------- Code lesen

export function readCode(sourceFolder) {
  const files = listFiles(sourceFolder)
    .filter((path) => /\.ts$/.test(path))
    .filter((path) => !/\.(spec|test|stories|d)\.ts$/.test(path))
    .map((path) => readSourceFile(path, sourceFolder));
  const classes = files.flatMap((file) => file.classes);
  for (const entry of classes) addInherited(entry, classes);

  const components = classes.filter((entry) => entry.kind === "component");
  for (const entry of components) {
    entry.uses = components
      .filter((other) => isUsedBy(other, entry))
      .map((other) => other.name);
  }
  return {
    files,
    classes,
    components,
    services: [
      ...classes.filter((entry) => entry.kind === "service"),
      ...files.flatMap((file) => file.tokens),
    ],
    pages: findPages(files, components),
    root: findRoot(files),
  };
}

function readSourceFile(path, sourceFolder) {
  const file = toSlashes(relative(sourceFolder, path));
  const { code, bare } = maskSource(readFileSync(path, "utf8"));
  const classes = readClasses(path, file, code, bare, sourceFolder);
  const exported = [
    ...bare.matchAll(
      /\bexport\s+(?:default\s+)?(?:abstract\s+)?(?:async\s+)?(?:function|const|class)\s+(\w+)/g,
    ),
  ].map((match) => ({ name: match[1], index: match.index }));
  return {
    path,
    file,
    code,
    bare,
    classes,
    exports: exported.map((entry) => entry.name),
    imports: [...bare.matchAll(/\bimport\s+(?:type\s+)?\{([^}]*)\}/g)].flatMap(
      (match) =>
        match[1]
          .split(",")
          .map((part) => part.trim().replace(/^type\s+/, ""))
          .map((part) => part.split(/\s+as\s+/)[0]),
    ),
    tokens: [
      ...bare.matchAll(/\bconst\s+(\w+)[^=;]*=\s*new\s+InjectionToken\b/g),
    ].map((match) => ({ name: match[1], file, injects: [] })),
    functionInjects: readFunctionInjects(bare, classes, exported),
  };
}

// Blendet Kommentare aus. `bare` verdeckt zusätzlich den Inhalt von Zeichenketten. Beide behalten
// die Länge des Originals, damit Fundstellen übereinstimmen.
function maskSource(source) {
  const pattern =
    /\/\/[^\n]*|\/\*[^]*?\*\/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[^]|[^`\\])*`/g;
  return {
    code: source.replace(pattern, (text) =>
      text.startsWith("/") ? blank(text) : text,
    ),
    bare: source.replace(pattern, (text) =>
      text.startsWith("/")
        ? blank(text)
        : text[0] + blank(text.slice(1, -1)) + text[0],
    ),
  };
}

function blank(text) {
  return text.replace(/[^\n]/g, " ");
}

function readClasses(path, file, code, bare, sourceFolder) {
  const classes = [];
  let previousEnd = 0;
  for (const match of bare.matchAll(
    /\bclass\s+(\w+)(?:\s*<[^{]*?>)?(?:\s+extends\s+(\w+))?[^{]*\{/g,
  )) {
    if (match.index < previousEnd) continue;
    const bodyStart = match.index + match[0].length - 1;
    const end = findClosing(bare, bodyStart);
    const decorator = readDecorator(code, bare, previousEnd, match.index);
    const body = bare.slice(bodyStart, end);
    classes.push({
      name: match[1],
      parent: match[2],
      file,
      start: match.index,
      end,
      kind: decorator.kind,
      selector: readText(decorator.metadata, "selector"),
      ...readTemplate(decorator.metadata, path, sourceFolder),
      body,
      inputs: readMembers(body, "input|model", "Input"),
      outputs: readMembers(body, "output|outputFromObservable", "Output"),
      injects: readInjects(body),
    });
    previousEnd = end;
  }
  return classes;
}

function readDecorator(code, bare, from, to) {
  const kinds = {
    Component: "component",
    Directive: "directive",
    Injectable: "service",
    Service: "service",
  };
  const pattern = /@(Component|Directive|Injectable|Service)\s*\(/g;
  const match = [...bare.slice(from, to).matchAll(pattern)].at(-1);
  if (!match) return { kind: undefined, metadata: "" };
  const open = from + match.index + match[0].length - 1;
  return {
    kind: kinds[match[1]],
    metadata: code.slice(open, findClosing(bare, open)),
  };
}

function readText(metadata, key) {
  const match = new RegExp(`\\b${key}\\s*:\\s*(['"\`])([^]*?)\\1`).exec(
    metadata,
  );
  return match?.[2];
}

function readTemplate(metadata, path, sourceFolder) {
  const url = readText(metadata, "templateUrl");
  if (!url) return { html: readText(metadata, "template") ?? "" };
  const templatePath = resolve(dirname(path), url);
  return {
    template: toSlashes(relative(sourceFolder, templatePath)),
    html: existsSync(templatePath) ? readFileSync(templatePath, "utf8") : "",
  };
}

function readMembers(body, functions, decorator) {
  const signals = new RegExp(
    `(\\w+)\\s*(?::[^=;]+)?=\\s*(?:${functions})(?:\\.required)?\\s*[<(]`,
    "g",
  );
  const decorated = new RegExp(
    `@${decorator}\\s*\\([^)]*\\)\\s*(?:(?:public|readonly|override|declare|set|get)\\s+)*(\\w+)`,
    "g",
  );
  return unique(
    [...body.matchAll(signals), ...body.matchAll(decorated)].map(
      (match) => match[1],
    ),
  );
}

function readInjects(body) {
  const calls = [...body.matchAll(injectPattern())].map((match) => match[1]);
  const constructor = /\bconstructor\s*\(/.exec(body);
  if (!constructor) return unique(calls);
  const open = constructor.index + constructor[0].length - 1;
  const parameters = body.slice(open, findClosing(body, open));
  const types = [
    ...parameters.matchAll(/@Inject\(\s*(\w+)|:\s*([A-Z]\w*)/g),
  ].map((match) => match[1] ?? match[2]);
  return unique([...calls, ...types]);
}

// Guards, Resolver und Fabriken: inject() außerhalb von Klassen zählt zum Export davor.
function readFunctionInjects(bare, classes, exported) {
  return [...bare.matchAll(injectPattern())]
    .filter(
      ({ index }) =>
        !classes.some((entry) => index > entry.start && index < entry.end),
    )
    .map(({ 1: service, index }) => ({
      service,
      user: exported.filter((entry) => entry.index < index).at(-1)?.name,
    }))
    .filter((entry) => entry.user);
}

function injectPattern() {
  return /\binject\s*(?:<[^()]*>)?\(\s*(\w+)/g;
}

function findClosing(text, open) {
  const pairs = { "(": ")", "{": "}", "[": "]" };
  const closing = pairs[text[open]];
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    if (text[index] === text[open]) depth++;
    if (text[index] === closing && --depth === 0) return index + 1;
  }
  return text.length;
}

function addInherited(entry, classes, visited = new Set()) {
  if (!entry.parent || visited.has(entry)) return;
  visited.add(entry);
  const parent = classes.find((other) => other.name === entry.parent);
  if (!parent) return;
  addInherited(parent, classes, visited);
  for (const key of ["inputs", "outputs", "injects"]) {
    entry[key] = unique([...entry[key], ...parent[key]]);
  }
}

function isUsedBy(component, user) {
  const html = user.html.replace(/<!--[^]*?-->/g, "");
  const tags = html.matchAll(
    /<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g,
  );
  const selectors = (component.selector ?? "").split(",").filter(Boolean);
  for (const [, tag, attributes] of tags) {
    if (selectors.some((selector) => matches(selector, tag, attributes))) {
      return true;
    }
  }
  // Dialoge und dynamisch erzeugte Komponenten stehen nicht im Template.
  return new RegExp(
    `\\.(?:open|openFromComponent|createComponent)\\s*(?:<[^()]*>)?\\(\\s*${component.name}\\b`,
  ).test(user.body);
}

function matches(selector, tag, attributes) {
  const simple = selector.trim().replace(/:not\([^)]*\)/g, "");
  const element = /^[\w-]+/.exec(simple)?.[0];
  const names = [...simple.matchAll(/\[([\w-]+)/g)].map((match) => match[1]);
  if (!element && names.length === 0) return false;
  if (element && element !== tag) return false;
  const plain = attributes.replace(/"[^"]*"|'[^']*'/g, "");
  return names.every((name) =>
    new RegExp(`(?:^|[\\s[(])${name}(?![\\w-])`).test(plain),
  );
}

function findPages(files, components) {
  const names = files.flatMap(({ path, code, bare }) => {
    const lazy = [
      ...code.matchAll(
        /\bloadComponent\s*:\s*(?:async\s*)?\(\)\s*=>\s*import\(\s*['"`]([^'"`]+)['"`]\s*,?\s*\)(?:\s*\.then\(\s*\(?\s*\w+\s*\)?\s*=>\s*\w+\.(\w+))?/g,
      ),
    ].map(([, target, name]) => name ?? nameInFile(path, target, components));
    const direct = /\bpath\s*:/.test(bare)
      ? [...bare.matchAll(/\bcomponent\s*:\s*([A-Z]\w*)/g)].map(
          (match) => match[1],
        )
      : [];
    return [...lazy, ...direct];
  });
  return unique(names).filter((name) =>
    components.some((entry) => entry.name === name),
  );
}

// Ohne .then() lädt die Route den Default-Export.
function nameInFile(path, target, components) {
  const wanted = toSlashes(resolve(dirname(path), target)).replace(
    /\.[jt]s$/,
    "",
  );
  return components.find((entry) =>
    wanted.endsWith(`/${entry.file.replace(/\.ts$/, "")}`),
  )?.name;
}

function findRoot(files) {
  for (const { bare } of files) {
    const match =
      /\bbootstrapApplication\(\s*(\w+)/.exec(bare) ??
      /\bbootstrap\s*:\s*\[\s*(\w+)/.exec(bare);
    if (match) return match[1];
  }
  return undefined;
}

function componentUsers(code, name) {
  return code.components
    .filter((entry) => entry.uses.includes(name))
    .map((entry) => entry.name);
}

function serviceUsers(code, name) {
  return unique([
    ...code.classes
      .filter((entry) => entry.injects.includes(name))
      .map((entry) => entry.name),
    ...code.files.flatMap((file) =>
      file.functionInjects
        .filter((entry) => entry.service === name)
        .map((entry) => entry.user),
    ),
  ]);
}

// ---------------------------------------------------------------- Karte prüfen

export function checkMap(mapPath) {
  const html = readFileSync(mapPath, "utf8");
  const map = readMapData(html);
  const sourceFolder = resolve(dirname(mapPath), map.sourcePath);
  if (!isFolder(sourceFolder)) {
    return [`Quellordner ${map.sourcePath} gibt es nicht`];
  }
  const code = readCode(sourceFolder);
  const scope = { map, mapPath, sourceFolder, code };
  return unique([
    ...checkLinks(scope),
    ...checkCompleteness(scope),
    ...Object.entries(map.components).flatMap(([name, entry]) =>
      checkComponent(scope, name, entry),
    ),
    ...map.parts.flatMap((part) => checkPart(scope, part)),
    ...checkTree(scope, map.tree, []),
    ...checkNames(scope, html),
  ]);
}

export function readMapData(html) {
  const match = /<script[^>]*\bid="map-data"[^>]*>([^]*?)<\/script>/.exec(html);
  if (!match) throw new Error("Datenblock „map-data“ fehlt");
  const data = JSON.parse(match[1]);
  for (const key of ["level", "sourcePath", "components", "tree", "flows"]) {
    if (!data[key]) throw new Error(`Angabe „${key}“ fehlt im Datenblock`);
  }
  if (data.level === "feature" && !data.folder) {
    throw new Error("Angabe „folder“ fehlt im Datenblock");
  }
  return { ...data, parts: data.parts ?? [], links: data.links ?? [] };
}

function checkLinks({ map, mapPath, sourceFolder }) {
  const targets = [
    ...map.links.map((link) => link.href),
    ...Object.values(map.components).map((entry) => entry.map),
  ].filter((target) => target && !/^https?:/.test(target));
  const files = [...Object.values(map.components), ...map.parts].flatMap(
    (entry) => entry.files ?? [],
  );
  return [
    ...targets
      .filter((target) => !existsSync(resolve(dirname(mapPath), target)))
      .map((target) => `Link auf ${target} führt ins Leere`),
    ...files
      .filter((file) => !existsSync(join(sourceFolder, file)))
      .map((file) => `Datei ${file} gibt es nicht`),
  ];
}

function checkCompleteness(scope) {
  const { map, code } = scope;
  const partNames = new Set(map.parts.map((part) => part.name));
  const { components, parts } =
    map.level === "app" ? requiredForApp(scope) : requiredForFeature(scope);
  return [
    ...components
      .filter((name) => !map.components[name])
      .map((name) => `${name}: Komponente fehlt auf der Karte`),
    ...parts
      .filter((name) => !partNames.has(name) && !map.components[name])
      .map((name) => `${name}: fehlt in der Tabelle der Bausteine`),
    ...(map.level === "feature"
      ? Object.keys(map.components)
          .filter((name) => !components.includes(name))
          .filter((name) => findComponent(code, name))
          .map((name) => `${name}: gehört nicht zu diesem Feature`)
      : []),
  ];
}

function requiredForFeature({ map, code }) {
  const own = code.components
    .filter((entry) => isInside(entry.file, map.folder))
    .map((entry) => entry.name);
  const components = collect(
    own,
    (name) => findComponent(code, name)?.uses ?? [],
  );
  const services = new Set(code.services.map((entry) => entry.name));
  const injected = collect(components, (name) =>
    (
      findComponent(code, name) ??
      code.services.find((entry) => entry.name === name)
    ).injects.filter((service) => services.has(service)),
  );
  return { components, parts: injected.filter((name) => services.has(name)) };
}

// Seiten sind auf der App-Karte Endpunkte; ihr Inneres zeigt die Feature-Karte.
function requiredForApp(scope) {
  const { code } = scope;
  const start = code.root ? [code.root] : [];
  const components = collect([...start, ...code.pages], (name) =>
    code.pages.includes(name) ? [] : (findComponent(code, name)?.uses ?? []),
  );
  const folders = pageFolders(scope);
  const parts = [...code.components, ...code.services]
    .filter((entry) => !folders.some((folder) => isInside(entry.file, folder)))
    .map((entry) => entry.name);
  return { components, parts };
}

function pageFolders({ map, mapPath, code }) {
  const rootFolder = dirname(findComponent(code, code.root)?.file ?? "");
  return code.pages
    .map((name) => {
      const linked = map.components[name]?.map;
      const path = linked && resolve(dirname(mapPath), linked);
      return path && existsSync(path)
        ? readMapData(readFileSync(path, "utf8")).folder
        : dirname(findComponent(code, name).file);
    })
    .filter((folder) => folder && folder !== rootFolder);
}

function checkComponent({ map, code }, name, entry) {
  const actual = findComponent(code, name);
  if (!actual) return [`${name}: Komponente gibt es im Code nicht`];
  const problems = [
    ...compare(name, "Input", namesOf(entry.inputs), actual.inputs),
    ...compare(name, "Output", namesOf(entry.outputs), actual.outputs),
    ...checkServices(code, name, namesOf(entry.services), actual.injects),
    ...checkUsers(map, name, entry, componentUsers(code, name)),
  ];
  if (!entry.files?.includes(actual.file)) {
    problems.push(`${name}: liegt in ${actual.file}`);
  }
  if (code.pages.includes(name) !== (entry.route !== undefined)) {
    problems.push(
      entry.route === undefined
        ? `${name}: ist über eine Route erreichbar, „route“ fehlt`
        : `${name}: ist über keine Route erreichbar`,
    );
  }
  const shared = !isInside(actual.file, map.folder ?? "");
  if (map.level === "feature" && shared !== Boolean(entry.shared)) {
    problems.push(
      `${name}: liegt ${shared ? "außerhalb" : "innerhalb"} des Features, „shared“ passt nicht`,
    );
  }
  return problems;
}

// Dienste von Angular selbst dürfen auf der Karte fehlen, eigene nicht.
function checkServices(code, name, listed, injected) {
  const own = new Set(code.services.map((entry) => entry.name));
  return compare(
    name,
    "Service",
    listed,
    injected.filter((service) => own.has(service) || listed.includes(service)),
  );
}

function checkPart({ map, code }, part) {
  const component = findComponent(code, part.name);
  const service = code.services.find((entry) => entry.name === part.name);
  if (component || service) {
    const problems = part.files?.includes((component ?? service).file)
      ? []
      : [`${part.name}: liegt in ${(component ?? service).file}`];
    const users = component
      ? componentUsers(code, part.name)
      : serviceUsers(code, part.name);
    return [...problems, ...checkUsers(map, part.name, part, users)];
  }
  const source = code.files.find((file) => part.files?.includes(file.file));
  if (!source?.exports.includes(part.name)) {
    return [`${part.name}: gibt es im Code an der genannten Stelle nicht`];
  }
  return checkFunctionUsers(map, code, part);
}

// Bei Funktionen zählt der Import. Exportiert die Datei mehrere Namen der Karte, genügt einer.
function checkFunctionUsers(map, code, part) {
  const listed = namesOf(part.usedBy);
  const importing = code.files.filter((file) =>
    file.imports.includes(part.name),
  );
  const known = new Set([
    ...Object.keys(map.components),
    ...map.parts.map((entry) => entry.name),
  ]);
  return [
    ...listed
      .filter((user) => !importing.some((file) => file.exports.includes(user)))
      .map((user) => `${part.name}: wird von ${user} nicht verwendet`),
    ...importing
      .map((file) => file.exports.filter((name) => known.has(name)))
      .filter((names) => names.length > 0)
      .filter((names) => !names.some((name) => listed.includes(name)))
      .map((names) => `${part.name}: Verwender ${names[0]} fehlt`),
  ];
}

// Eine Feature-Karte nennt nur Verwender, die selbst auf ihr stehen, die App-Karte alle.
function checkUsers(map, name, entry, actual) {
  const known = new Set([
    ...Object.keys(map.components),
    ...map.parts.map((part) => part.name),
  ]);
  const expected =
    map.level === "app" ? actual : actual.filter((user) => known.has(user));
  const listed = namesOf(entry.usedBy);
  return [
    ...expected
      .filter((user) => !listed.includes(user))
      .map((user) => `${name}: Verwender ${user} fehlt`),
    ...listed
      .filter((user) => !actual.includes(user))
      .map((user) => `${name}: wird von ${user} nicht verwendet`),
  ];
}

function compare(name, label, listed, actual) {
  return [
    ...actual
      .filter((entry) => !listed.includes(entry))
      .map((entry) => `${name}: ${label} „${entry}“ fehlt auf der Karte`),
    ...listed
      .filter((entry) => !actual.includes(entry))
      .map((entry) => `${name}: ${label} „${entry}“ gibt es im Code nicht`),
  ];
}

// Projizierte Inhalte hängen unter der Komponente, die sie platziert. Verwendet werden sie von
// einer weiter oben, deshalb genügt irgendein Vorfahre.
function checkTree(scope, node, ancestors) {
  const { code } = scope;
  const isPage = code.pages.includes(node.name);
  const users = componentUsers(code, node.name);
  const isPlaced =
    ancestors.length === 0 ||
    isPage ||
    users.some((user) => ancestors.includes(user));
  return [
    ...(isPlaced || !findComponent(code, node.name)
      ? []
      : [`Baum: ${node.name} wird von keiner Komponente darüber verwendet`]),
    ...(node.children ?? []).flatMap((child) =>
      checkTree(scope, child, [...ancestors, node.name]),
    ),
  ];
}

function checkNames({ map }, html) {
  const components = new Set(Object.keys(map.components));
  const all = new Set([...components, ...map.parts.map((part) => part.name)]);
  const inTree = treeNames(map.tree);
  const sketch = [
    ...html
      .replace(/<(script|style)\b[^]*?<\/\1>/g, "")
      .matchAll(/\bdata-component="([^"]*)"/g),
  ].map((match) => match[1]);
  return [
    ...inTree
      .filter((name) => !components.has(name))
      .map((name) => `Baum: ${name} ist nicht beschrieben`),
    ...[...components]
      .filter((name) => !inTree.includes(name))
      .map((name) => `${name}: fehlt im Baum`),
    ...sketch
      .filter((name) => !components.has(name))
      .map((name) => `Seitenaufbau: ${name} ist nicht beschrieben`),
    ...[...components]
      .filter((name) => !sketch.includes(name))
      .map((name) => `${name}: fehlt im Seitenaufbau`),
    ...map.flows.flatMap((flow) =>
      flow.steps
        .filter((step) => !step.external && !all.has(step.name))
        .map((step) => `Ablauf „${flow.title}“: ${step.name} ist unbekannt`),
    ),
  ];
}

// ---------------------------------------------------------------- Kleine Helfer

function treeNames(node) {
  return [node.name, ...(node.children ?? []).flatMap(treeNames)];
}

function collect(start, next) {
  const found = new Set(start);
  for (const name of found) for (const other of next(name)) found.add(other);
  return [...found];
}

function findComponent(code, name) {
  return code.components.find((entry) => entry.name === name);
}

function namesOf(entries = []) {
  return entries.map((entry) =>
    typeof entry === "string" ? entry : entry.name,
  );
}

function isInside(file, folder) {
  return file.startsWith(`${folder}/`);
}

function isFolder(path) {
  return existsSync(path) && statSync(path).isDirectory();
}

function toSlashes(path) {
  return path.split(sep).join("/");
}

function unique(values) {
  return [...new Set(values)];
}
