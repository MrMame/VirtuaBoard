// ========================================================================================
//  Beschreibung:
//
//  - Gemeinsame Helfer der API-Tests: Anfragen an PocketBase, Anmeldung und Testbilder.
//========================================================================================

import assert from "node:assert/strict";
import { SUPERUSER } from "./pocketbase-test-server.mjs";

export const DUNGEON_MASTER = {
  identity: "dm@example.com",
  password: "test-dungeonmaster-123",
};
// Je 1x1 Pixel
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
export const GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);

// Meldet den Superuser an, legt das Konto des Dungeonmasters an und meldet auch dieses an.
export async function loginTestAccounts(url) {
  const superuser = await login(url, "_superusers", SUPERUSER);
  const { status } = await createUser(url, superuser, DUNGEON_MASTER.identity);
  assert.equal(status, 200);
  return { superuser, dm: await login(url, "users", DUNGEON_MASTER) };
}

export function createUser(url, token, email) {
  const { password } = DUNGEON_MASTER;
  return sendRecord(url, "POST", "users", {
    token,
    data: { email, password, passwordConfirm: password },
  });
}

export function sendRecord(
  url,
  method,
  collection,
  { id, query = "", ...options } = {},
) {
  const path = id ? `records/${id}${query}` : `records${query}`;
  return request(
    url,
    method,
    `/api/collections/${collection}/${path}`,
    options,
  );
}

export async function request(url, method, path, { token, data } = {}) {
  const headers = token ? { Authorization: token } : {};
  const isForm = data instanceof FormData;
  if (data && !isForm) headers["Content-Type"] = "application/json";
  const response = await fetch(`${url}${path}`, {
    method,
    headers,
    body: isForm ? data : data && JSON.stringify(data),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

export async function downloadPicture(url, collection, { id, picture }) {
  const response = await fetch(
    `${url}/api/files/${collection}/${id}/${picture}`,
  );
  assert.equal(response.status, 200);
  return Buffer.from(await response.arrayBuffer());
}

export function pictureForm({ name, content }) {
  const form = new FormData();
  if (name) form.set("name", name);
  if (content) form.set("picture", new Blob([content]), "bild.png");
  return form;
}

async function login(url, collection, credentials) {
  const { body } = await request(
    url,
    "POST",
    `/api/collections/${collection}/auth-with-password`,
    { data: credentials },
  );
  assert.ok(body.token, `Anmeldung an ${collection} fehlgeschlagen`);
  return body.token;
}
