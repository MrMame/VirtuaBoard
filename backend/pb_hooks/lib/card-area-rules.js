// Regeln, wann eine Karte in einem Bereich liegen darf. Einzige Stelle dafür, sie gilt für die
// Routen und für direktes Schreiben. Ohne PocketBase-Funktionen, damit die Datei auch in den
// Node-Tests läuft.

module.exports = { findAreaError };

// Liefert eine Fehlermeldung oder null, wenn die Zuordnung erlaubt ist.
// area:     { name, slots, allowedCardType }, slots 0 = unbegrenzt, allowedCardType "" = alle
// previous: gespeicherter Stand der Zuordnung { character, card, area, quantity } oder null
// next:     neuer Stand mit denselben Feldern
// cardType: Kartentyp der neuen Karte
// occupiedByOthers: Summe der Exemplare aller anderen Zuordnungen in diesem Bereich
function findAreaError({ area, previous, next, cardType, occupiedByOthers }) {
  const staysInArea =
    previous !== null &&
    previous.character === next.character &&
    previous.area === next.area;
  const previousQuantity = staysInArea ? previous.quantity : 0;
  const isIncrease = next.quantity > previousQuantity;
  const isOtherCard = !staysInArea || previous.card !== next.card;

  // Was schon liegt, bleibt erlaubt, auch wenn Slotzahl oder Typ später geändert wurden.
  if (
    (isIncrease || isOtherCard) &&
    area.allowedCardType !== "" &&
    area.allowedCardType !== cardType
  ) {
    return `Der Bereich „${area.name}“ nimmt diesen Kartentyp nicht an.`;
  }
  if (
    isIncrease &&
    area.slots > 0 &&
    occupiedByOthers + next.quantity > area.slots
  ) {
    const free = Math.max(0, area.slots - occupiedByOthers - previousQuantity);
    const added = next.quantity - previousQuantity;
    return (
      `Im Bereich „${area.name}“ ist nicht genug Platz: ` +
      `${free} von ${area.slots} Slots frei, ${added} benötigt.`
    );
  }
  return null;
}
