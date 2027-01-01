// ========================================================================================
//  Beschreibung:
//
//  - Tests des Prüfskripts mit einem kleinen Angular-Projekt. Ordnernamen und Präfix weichen
//    absichtlich von den üblichen ab, weil der Skill in fremden Projekten laufen soll.
// ========================================================================================

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkMap, readCode, scanProject } from "./check-map.mjs";

const SKILL_FOLDER = dirname(fileURLToPath(import.meta.url));
const SHOP_MAP = "docs/architecture/shop-component-map.html";
const APP_MAP = "docs/architecture/app-component-map.html";

const SOURCES = {
  "client/angular.json": JSON.stringify({
    projects: {
      web: { projectType: "application", root: "", sourceRoot: "code" },
      kit: { projectType: "library", root: "kit", sourceRoot: "kit/src" },
    },
  }),
  "client/code/main.ts": "bootstrapApplication(Shell, config);",
  "client/code/shell.ts": `
    @Component({ selector: 'my-shell', template: '<my-badge /><router-outlet />' })
    export class Shell {}`,
  "client/code/routes.ts": `
    export const routes = [
      { path: 'shop', loadComponent: () => import('./areas/shop/shop').then((m) => m.Shop) },
    ];
    export const guard = () => inject(Session).active;`,
  "client/code/session.ts":
    "@Injectable({ providedIn: 'root' }) export class Session {}",
  "client/code/areas/shop/shop.ts": `
    import { price } from './price';
    // <my-ghost> und inject(Ghost) stehen nur im Kommentar.
    @Component({ selector: 'my-shop', templateUrl: './shop.html' })
    export class Shop {
      private readonly cart = inject(Cart);
      private readonly router = inject(Router);
    }`,
  "client/code/areas/shop/shop.html": `
    <!-- <my-ghost /> -->
    <my-item [title]="a > b ? 'x' : 'y'" (picked)="pick()"><my-badge /></my-item>`,
  "client/code/areas/shop/item.ts": `
    @Component({ selector: 'my-item', template: \`<ng-content />\` })
    export class Item {
      readonly title = input.required<string>();
      readonly picked = output<void>();
    }`,
  "client/code/areas/shop/cart.ts": `
    @Injectable() export class Cart { constructor(private session: Session) {} }`,
  "client/code/areas/shop/price.ts": "export function price() {}",
  "client/code/common/badge.ts": `
    @Component({ selector: 'my-badge', template: '' })
    export class Badge {}`,
  "client/code/common/ghost.ts": `
    @Component({ selector: 'my-ghost', template: '' })
    export class Ghost {}`,
};

let project;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "component-map-"));
  for (const [path, content] of Object.entries(SOURCES)) write(path, content);
  writeMap(SHOP_MAP, shopMap());
  writeMap(APP_MAP, appMap());
});

afterEach(() => rmSync(project, { recursive: true, force: true }));

test("erkennt App, Seiten und Verwender ohne Konfiguration", () => {
  const { maps, apps } = scanProject(project);
  assert.deepEqual(maps, [APP_MAP, SHOP_MAP]);
  assert.equal(apps.length, 1);
  assert.equal(apps[0].sourceFolder, "client/code");
  assert.equal(apps[0].root, "Shell");
  assert.deepEqual(apps[0].pages, ["Shop"]);
  const users = Object.fromEntries(
    [...apps[0].components, ...apps[0].services].map((entry) => [
      entry.name,
      entry.usedBy.toSorted(),
    ]),
  );
  assert.deepEqual(users, {
    Shell: [],
    Shop: [],
    Item: ["Shop"],
    Badge: ["Shell", "Shop"],
    Ghost: [],
    Cart: ["Shop"],
    Session: ["Cart", "guard"],
  });
});

test("liest Dekoratoren, Vererbung, Attribut-Selektoren, Dialoge und Default-Exporte", () => {
  write(
    "client/code/base.ts",
    `export abstract class Base {
       @Input({ required: true }) label = '';
       @Input() set size(value: string) {}
       @Output() readonly closed = new EventEmitter<void>();
     }`,
  );
  write(
    "client/code/fancy.ts",
    `@Component({ selector: 'button[myFancy], my-fancy', template: '' })
     export default class Fancy extends Base { width = model<number>(); }`,
  );
  write(
    "client/code/opener.ts",
    `@Component({ selector: 'my-opener', template: '<button myFancy></button>' })
     export class Opener { open() { this.dialog.open(Ghost); } }
     const more = [{ path: 'x', loadComponent: () => import('./fancy') }];`,
  );
  const code = readCode(join(project, "client/code"));
  const fancy = code.components.find((entry) => entry.name === "Fancy");
  const opener = code.components.find((entry) => entry.name === "Opener");
  assert.deepEqual(fancy.inputs.toSorted(), ["label", "size", "width"]);
  assert.deepEqual(fancy.outputs, ["closed"]);
  assert.deepEqual(opener.uses.toSorted(), ["Fancy", "Ghost"]);
  assert.ok(code.pages.includes("Fancy"));
});

test("meldet bei passenden Karten nichts", () => {
  assert.deepEqual(check(SHOP_MAP), []);
  assert.deepEqual(check(APP_MAP), []);
});

test("meldet fehlende und überzählige Komponenten", () => {
  const map = shopMap();
  delete map.components.Item;
  map.components.Ghost = component("common/ghost.ts", { shared: true });
  map.components.Gone = component("common/gone.ts", { shared: true });
  writeMap(SHOP_MAP, map);
  assertReports(SHOP_MAP, [
    "Item: Komponente fehlt auf der Karte",
    "Baum: Item ist nicht beschrieben",
    "Ghost: gehört nicht zu diesem Feature",
    "Gone: Komponente gibt es im Code nicht",
    "Datei common/gone.ts gibt es nicht",
  ]);
});

test("meldet abweichende Inputs, Outputs, Services und Verwender", () => {
  const map = shopMap();
  Object.assign(map.components.Item, {
    inputs: ["name"],
    outputs: [],
    usedBy: ["Badge"],
  });
  map.components.Shop.services = [];
  map.parts[0].usedBy = [];
  map.parts[2].usedBy = ["Item"];
  writeMap(SHOP_MAP, map);
  assertReports(SHOP_MAP, [
    "Item: Input „title“ fehlt auf der Karte",
    "Item: Input „name“ gibt es im Code nicht",
    "Item: Output „picked“ fehlt auf der Karte",
    "Item: Verwender Shop fehlt",
    "Item: wird von Badge nicht verwendet",
    "Shop: Service „Cart“ fehlt auf der Karte",
    "Cart: Verwender Shop fehlt",
    "price: wird von Item nicht verwendet",
    "price: Verwender Shop fehlt",
  ]);
});

test("meldet Fehler in Baum, Seitenaufbau, Abläufen und Links", () => {
  const map = shopMap();
  map.tree = { name: "Item", children: [{ name: "Shop" }] };
  map.flows[0].steps.push({ name: "Nobody" });
  map.links = [{ label: "x", href: "missing.html" }];
  writeMap(SHOP_MAP, map, ["Shop", "Item", "Other"]);
  assertReports(SHOP_MAP, [
    "Badge: fehlt im Baum",
    "Badge: fehlt im Seitenaufbau",
    "Seitenaufbau: Other ist nicht beschrieben",
    "Ablauf „Laden“: Nobody ist unbekannt",
    "Link auf missing.html führt ins Leere",
  ]);
  map.tree = { name: "Badge", children: [{ name: "Item" }, { name: "Shop" }] };
  writeMap(SHOP_MAP, map);
  assertReports(SHOP_MAP, [
    "Baum: Item wird von keiner Komponente darüber verwendet",
  ]);
});

test("meldet auf der App-Karte fehlende Seiten, Bausteine und Verwender", () => {
  const map = appMap();
  delete map.components.Shop;
  map.components.Badge.usedBy = ["Shell"];
  map.parts = [];
  writeMap(APP_MAP, map);
  assertReports(APP_MAP, [
    "Shop: Komponente fehlt auf der Karte",
    "Badge: Verwender Shop fehlt",
    "Ghost: fehlt in der Tabelle der Bausteine",
    "Session: fehlt in der Tabelle der Bausteine",
  ]);
});

test("läuft als Kopie in einem fremden Projekt ohne Pakete und npm-Scripts", () => {
  const copy = join(project, ".claude/skills/create-component-map");
  cpSync(SKILL_FOLDER, copy, { recursive: true });
  const ok = run(copy);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(run(copy, "scan").status, 0);

  write("client/code/areas/shop/item.ts", "export class Item {}");
  const failed = run(copy, SHOP_MAP);
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /✗ Item: Komponente gibt es im Code nicht/);

  rmSync(join(project, "client/angular.json"));
  const unknown = run(copy, "scan");
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /Quellordner angeben/);
  assert.equal(run(copy, "scan", "client/code").status, 0);
});

test("läuft auch über einen verlinkten Skill-Ordner", () => {
  const linked = join(project, "linked-skill");
  // „junction“ braucht unter Windows keine besonderen Rechte.
  symlinkSync(SKILL_FOLDER, linked, "junction");
  const result = run(linked);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /stimmt mit dem Code überein/);
});

function run(skillFolder, ...args) {
  return spawnSync(
    process.execPath,
    [join(skillFolder, "check-map.mjs"), ...args],
    { cwd: project, encoding: "utf8" },
  );
}

function check(path) {
  return checkMap(join(project, path));
}

function assertReports(path, expected) {
  const problems = check(path);
  for (const problem of expected) {
    assert.ok(
      problems.includes(problem),
      `„${problem}“ fehlt in:\n${problems.join("\n")}`,
    );
  }
}

function write(path, content) {
  const target = join(project, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function writeMap(path, map, sketch = Object.keys(map.components)) {
  const zones = sketch.map((name) => `<div data-component="${name}"></div>`);
  write(
    path,
    `${zones.join("")}<script type="application/json" id="map-data">${JSON.stringify(map)}</script>`,
  );
}

function component(file, rest = {}) {
  return { files: [file], purpose: "…", ...rest };
}

function shopMap() {
  return {
    level: "feature",
    sourcePath: "../../client/code",
    folder: "areas/shop",
    links: [{ label: "App", href: "app-component-map.html" }],
    components: {
      Shop: component("areas/shop/shop.ts", {
        route: "shop",
        services: ["Cart"],
      }),
      Item: component("areas/shop/item.ts", {
        inputs: [{ name: "title", note: "Text" }],
        outputs: ["picked"],
        usedBy: ["Shop"],
      }),
      Badge: component("common/badge.ts", { shared: true, usedBy: ["Shop"] }),
    },
    tree: {
      name: "Shop",
      children: [{ name: "Item", children: [{ name: "Badge" }] }],
    },
    flows: [
      {
        title: "Laden",
        steps: [{ name: "Server", external: true }, { name: "Cart" }],
      },
    ],
    parts: [
      { name: "Cart", files: ["areas/shop/cart.ts"], usedBy: ["Shop"] },
      { name: "Session", files: ["session.ts"], usedBy: ["Cart"] },
      { name: "price", files: ["areas/shop/price.ts"], usedBy: ["Shop"] },
    ],
  };
}

function appMap() {
  return {
    level: "app",
    sourcePath: "../../client/code",
    components: {
      Shell: component("shell.ts"),
      Shop: component("areas/shop/shop.ts", {
        route: "shop",
        map: "shop-component-map.html",
        services: ["Cart"],
      }),
      Badge: component("common/badge.ts", {
        shared: true,
        usedBy: ["Shell", "Shop"],
      }),
    },
    tree: { name: "Shell", children: [{ name: "Badge" }, { name: "Shop" }] },
    flows: [],
    parts: [
      { name: "Session", files: ["session.ts"], usedBy: ["Cart", "guard"] },
      { name: "Ghost", files: ["common/ghost.ts"], usedBy: [] },
    ],
  };
}
