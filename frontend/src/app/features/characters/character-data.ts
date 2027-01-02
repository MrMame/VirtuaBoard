// ========================================================================================
//  Beschreibung:
//
//  - Hält die Daten der Seite „Charaktere“ aktuell. Jede Änderung in PocketBase lädt alles neu,
//    damit auch neu angelegte Karten samt Bildern vollständig sind.
//========================================================================================

import { computed, DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, merge } from 'rxjs';
import { CharacterApi } from './character-api';
import { CharacterPageStorage } from './character-page-storage';
import { CharacterSnapshot } from './character-snapshot';
import { findChanges } from './find-changes';
import { sortCharacters } from './sort-characters';

// Bündelt Ereignisse, die eine einzige Änderung auslöst.
const RELOAD_DELAY_MS = 50;
const RETRY_DELAY_MS = 3000;
// PocketBase trennt untätige Verbindungen regelmäßig. Das SDK verbindet sofort neu, ohne Hinweis.
const LOST_NOTICE_DELAY_MS = 1000;
const HIGHLIGHT_MS = 2000;

@Service({ autoProvided: false })
export class CharacterData {
  private readonly api = inject(CharacterApi);
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(CharacterPageStorage);

  private readonly snapshot = signal<CharacterSnapshot | null>(null);
  private readonly loadFailed = signal(false);
  private readonly liveLost = signal(false);
  private readonly highlightRuns = signal<ReadonlyMap<string, number>>(new Map());
  private readonly currentId = signal(this.storage.loadCharacterId());

  readonly selectedId = this.currentId.asReadonly();
  /** null, bis die Liste zum ersten Mal geladen ist. */
  readonly characters = computed(() => this.snapshot()?.characters ?? null);
  readonly areas = computed(() => this.snapshot()?.areas ?? []);
  readonly selected = computed(() =>
    this.characters()?.find((character) => character.id === this.currentId()),
  );
  /** null, solange die Karten des ausgewählten Charakters noch laden. */
  readonly cards = computed(() => {
    const snapshot = this.snapshot();
    return snapshot?.characterId === this.currentId() ? snapshot.cards : null;
  });
  readonly connectionLost = computed(() => this.loadFailed() || this.liveLost());
  /** Schlüssel der gerade geänderten Karten und Endwerte, siehe find-changes.ts. */
  readonly highlighted = computed<ReadonlySet<string>>(() => new Set(this.highlightRuns().keys()));

  private destroyed = false;
  private isLive = false;
  private lastRun = 0;
  private appliedRun = 0;
  private reloadTimer?: ReturnType<typeof setTimeout>;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private connectTimer?: ReturnType<typeof setTimeout>;
  private lostTimer?: ReturnType<typeof setTimeout>;
  private unsubscribe?: () => void;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
    void this.reload();
    void this.connect();
    this.reloadOnWakeUp();
  }

  select(id: string): void {
    this.storage.saveCharacterId(id);
    if (id === this.currentId()) return;
    this.currentId.set(id);
    this.highlightRuns.set(new Map());
    void this.reload();
  }

  private async connect(): Promise<void> {
    try {
      const unsubscribe = await this.api.subscribe({
        changed: () => this.scheduleReload(),
        connected: () => this.handleConnected(),
        disconnected: () => this.handleDisconnected(),
      });
      if (this.destroyed) {
        unsubscribe();
        return;
      }
      this.unsubscribe = unsubscribe;
      this.handleConnected();
    } catch {
      if (this.destroyed) return;
      this.liveLost.set(true);
      this.connectTimer = setTimeout(() => void this.connect(), RETRY_DELAY_MS);
    }
  }

  private handleConnected(): void {
    if (this.isLive || this.destroyed) return;
    this.isLive = true;
    clearTimeout(this.lostTimer);
    this.liveLost.set(false);
    void this.reload(); // Während der Unterbrechung gab es keine Ereignisse.
  }

  private handleDisconnected(): void {
    this.isLive = false;
    clearTimeout(this.lostTimer);
    this.lostTimer = setTimeout(() => this.liveLost.set(true), LOST_NOTICE_DELAY_MS);
  }

  // Handys unterbrechen Seiten im Hintergrund, ohne dass die Verbindung sichtbar abbricht.
  private reloadOnWakeUp(): void {
    merge(
      fromEvent(this.document, 'visibilitychange').pipe(filter(() => !this.document.hidden)),
      fromEvent(this.document.defaultView!, 'online'),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.reload());
  }

  private scheduleReload(): void {
    this.reloadTimer ??= setTimeout(() => void this.reload(), RELOAD_DELAY_MS);
  }

  private async reload(): Promise<void> {
    clearTimeout(this.reloadTimer);
    clearTimeout(this.retryTimer);
    this.reloadTimer = undefined;
    const run = ++this.lastRun;
    const snapshot = await this.loadSnapshot().catch(() => null);
    if (this.destroyed) return;
    if (!snapshot) {
      // Läuft schon ein neuerer Versuch, entscheidet dessen Ergebnis.
      if (run === this.lastRun) this.scheduleRetry();
      return;
    }
    // Antworten können sich überholen.
    if (run < this.appliedRun || snapshot.characterId !== this.currentId()) return;
    this.appliedRun = run;
    this.loadFailed.set(false);
    this.highlightChanges(this.snapshot(), snapshot);
    this.snapshot.set(snapshot);
  }

  private scheduleRetry(): void {
    this.loadFailed.set(true);
    this.retryTimer = setTimeout(() => void this.reload(), RETRY_DELAY_MS);
  }

  private async loadSnapshot(): Promise<CharacterSnapshot> {
    const characterId = this.currentId();
    const [characters, areas, cards] = await Promise.all([
      this.api.loadCharacters(),
      this.api.loadAreas(),
      characterId ? this.api.loadCards(characterId) : [],
    ]);
    return { characters: sortCharacters(characters), areas, characterId, cards };
  }

  private highlightChanges(previous: CharacterSnapshot | null, next: CharacterSnapshot): void {
    if (previous?.characterId !== next.characterId) return;
    // Ein wieder freigegebener Charakter ist als Ganzes neu, nicht jede seiner Karten.
    if (!previous.characters.some(({ id }) => id === next.characterId)) return;
    const keys = findChanges(previous.cards, next.cards);
    if (keys.length === 0) return;
    const run = this.lastRun;
    this.highlightRuns.update(
      (runs) => new Map([...runs, ...keys.map((key) => [key, run] as const)]),
    );
    // Eine erneute Änderung verlängert das Leuchten, deshalb nur eigene Einträge entfernen.
    setTimeout(
      () =>
        this.highlightRuns.update((runs) => new Map([...runs].filter(([, own]) => own !== run))),
      HIGHLIGHT_MS,
    );
  }

  private stop(): void {
    this.destroyed = true;
    this.unsubscribe?.();
    for (const timer of [this.reloadTimer, this.retryTimer, this.connectTimer, this.lostTimer]) {
      clearTimeout(timer);
    }
  }
}
