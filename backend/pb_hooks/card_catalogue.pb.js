// Lehnt Karten mit fehlerhaften JSON-Feldern ab, bei jedem Speichern (API und
// Admin-Oberfläche). PocketBase führt den Handler isoliert aus, deshalb steht require darin.
onRecordValidate((e) => {
  const format = require(`${__hooks}/lib/card-format.js`);
  const errors = {
    attributes: format.findAttributesError(e.record.getString("attributes")),
    attributes_modifiers: format.findModifiersError(
      e.record.getString("attributes_modifiers"),
    ),
  };

  const invalidFields = Object.keys(errors).filter((field) => errors[field]);
  if (invalidFields.length > 0) {
    const details = {};
    for (const field of invalidFields) {
      details[field] = new ValidationError(
        "invalid_card_format",
        errors[field],
      );
    }
    const message = invalidFields.map((field) => errors[field]).join(" ");
    throw new BadRequestError(message, details);
  }

  e.next();
}, "card_catalogue");
