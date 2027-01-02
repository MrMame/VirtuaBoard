// Meldet Spielern live, wenn ein Charakter für sie verschwindet, siehe backend/docs/character_cards.md.
// Läuft erst nach dem Speichern, damit Spieler beim Neuladen schon den neuen Stand erhalten.
// PocketBase führt den Handler isoliert aus, deshalb steht require darin.
onRecordAfterUpdateSuccess((e) => {
  e.next();
  const { announceHiddenCharacter } = require(
    `${__hooks}/lib/character-visibility.js`,
  );
  announceHiddenCharacter(e.app, e.record);
}, "character_catalogue");
