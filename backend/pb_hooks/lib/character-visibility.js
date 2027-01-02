// PocketBase prüft die Leseregel gegen den neuen Stand und meldet Spielern deshalb nichts, wenn sie einen
// Charakter nicht mehr lesen dürfen. Für sie ist er gelöscht, also erhalten sie genau dieses Ereignis.

module.exports = { announceHiddenCharacter };

// Das ? verlangt PocketBase am Ende, damit auch Abonnements mit Optionen passen.
const TOPIC = "character_catalogue/*?";

function announceHiddenCharacter(app, character) {
  const wasReadable = isReadableForPlayers(character.original());
  if (!wasReadable || isReadableForPlayers(character)) return;

  const data = JSON.stringify({
    action: "delete",
    record: { id: character.id },
  });
  const clients = app.subscriptionsBroker().clients();
  for (const clientId in clients) {
    const client = clients[clientId];
    // Angemeldete dürfen den Charakter weiter lesen und erhalten das normale Ereignis.
    if (client.get("auth")) continue;
    for (const name in client.subscriptions(TOPIC)) {
      client.send(new SubscriptionMessage({ name, data }));
    }
  }
}

// Entspricht der Leseregel von character_catalogue für Spieler.
function isReadableForPlayers(character) {
  return character.getBool("is_visible") && !character.getBool("is_template");
}
