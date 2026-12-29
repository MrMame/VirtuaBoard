// ========================================================================================
//  Beschreibung:
//
//  - Rückmeldungen der Live-Verbindung zu PocketBase.
//========================================================================================

export interface LiveHandlers {
  /** Ein Datensatz wurde angelegt, geändert oder gelöscht. */
  readonly changed: () => void;
  /** Die Verbindung steht, auch nach jedem Wiederverbinden. */
  readonly connected: () => void;
  readonly disconnected: () => void;
}
