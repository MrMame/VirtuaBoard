// ========================================================================================
//  Beschreibung:
//
//  - Anfragen an PocketBase mit den Rechten des Superusers. Fehlerantworten werden zu Fehlern
//    mit lesbarer Meldung.
//========================================================================================

export async function loginSuperuser(url, credentials) {
  const path = "/api/collections/_superusers/auth-with-password";
  const response = await sendRequest(url, "POST", path, { data: credentials });
  if (response.status === 400) {
    throw new Error(
      "Anmeldung als Superuser fehlgeschlagen. POCKETBASE_SUPERUSER_EMAIL und " +
        "POCKETBASE_SUPERUSER_PASSWORD in .env prüfen. Gibt es das Konto noch nicht, zuerst " +
        "anlegen, siehe „Admin-Konto anlegen“ in README.md.",
    );
  }
  const { token } = await readBody(response, "POST", path);
  return createApi(url, token);
}

function createApi(url, token) {
  return {
    send: (method, path, data) => send(url, token, method, path, data),
    create: (collection, data) =>
      send(url, token, "POST", recordsPath(collection), data),
    count: (collection, filter = "") =>
      countRecords(url, token, collection, filter),
  };
}

async function send(url, token, method, path, data) {
  const response = await sendRequest(url, method, path, { token, data });
  return readBody(response, method, path);
}

async function countRecords(url, token, collection, filter) {
  const query = new URLSearchParams({ filter, perPage: "1" });
  const path = `${recordsPath(collection)}?${query}`;
  return (await send(url, token, "GET", path)).totalItems;
}

function recordsPath(collection) {
  return `/api/collections/${collection}/records`;
}

function sendRequest(url, method, path, { token, data }) {
  const headers = token ? { Authorization: token } : {};
  const isForm = data instanceof FormData;
  if (data && !isForm) headers["Content-Type"] = "application/json";
  return fetch(`${url}${path}`, {
    method,
    headers,
    body: isForm ? data : data && JSON.stringify(data),
  });
}

async function readBody(response, method, path) {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `PocketBase meldet ${response.status} bei ${method} ${path}: ${text}`,
    );
  }
  return text ? JSON.parse(text) : null;
}
