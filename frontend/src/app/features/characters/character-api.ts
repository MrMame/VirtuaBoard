// ========================================================================================
//  Beschreibung:
//
//  - Liest Charaktere, Bereiche und angelegte Karten aus PocketBase und meldet Änderungen.
//========================================================================================

import { inject, Service } from '@angular/core';
import { RecordModel } from 'pocketbase';
import { PocketBaseClient } from '../../core/pocketbase-client';
import { Character } from './character';
import { CharacterCard } from './character-card';
import { EquipmentArea } from './equipment-area';
import { LiveHandlers } from './live-handlers';

const LIVE_TOPICS = [
  'card_catalogue/*',
  'card_equipment_areas/*',
  'card_pictures/*',
  'card_types/*',
  'character_cards/*',
  'character_catalogue/*',
  'character_pictures/*',
];
// Meldet das SDK nach jedem Verbinden, sobald alle Abonnements wieder aktiv sind.
const CONNECT_TOPIC = 'PB_CONNECT';
const CARD_EXPAND = [
  'equipment_area',
  'card.card_type',
  'card.small_picture',
  'card.card_front_picture',
  'card.card_back_picture',
].join(',');

// Ohne requestKey bricht das SDK gleichartige laufende Anfragen ab.
const PARALLEL = { requestKey: null };

@Service()
export class CharacterApi {
  private readonly client = inject(PocketBaseClient).client;

  async loadCharacters(): Promise<Character[]> {
    const records = await this.client.collection('character_catalogue').getFullList({
      ...PARALLEL,
      expand: 'picture',
      filter: 'is_template = false',
    });
    return records.map((record) => ({
      id: record.id,
      name: record['name'],
      description: record['description'],
      picture: this.getPictureUrl(record, 'picture'),
    }));
  }

  async loadAreas(): Promise<EquipmentArea[]> {
    const records = await this.client.collection('card_equipment_areas').getFullList(PARALLEL);
    return records.map((record) => ({
      id: record.id,
      name: record['name'],
      slots: record['slots'],
      sortOrder: record['sort_order'],
    }));
  }

  /** Liefert die Karten in der Reihenfolge des Anlegens. */
  async loadCards(characterId: string): Promise<CharacterCard[]> {
    const records = await this.client.collection('character_cards').getFullList({
      ...PARALLEL,
      expand: CARD_EXPAND,
      filter: this.client.filter('character = {:characterId}', { characterId }),
      sort: 'created,id',
    });
    // Ohne Karte oder Bereich wurde der Datensatz während der Abfrage gelöscht.
    return records
      .filter((record) => record.expand?.['card'] && record.expand['equipment_area'])
      .map((record) => this.toCharacterCard(record));
  }

  /**
   * Abonniert alle Daten der Seite. Schlägt fehl, wenn PocketBase nicht erreichbar ist, nach einem
   * späteren Abbruch verbindet sich das SDK selbst neu. Die gelieferte Funktion beendet das Abonnement.
   */
  async subscribe(handlers: LiveHandlers): Promise<() => void> {
    const { realtime } = this.client;
    const subscriptions = [
      ...LIVE_TOPICS.map((topic) => ({ topic, listener: handlers.changed })),
      { topic: CONNECT_TOPIC, listener: handlers.connected },
    ];
    const unsubscribe = () => {
      realtime.onDisconnect = undefined;
      for (const { topic, listener } of subscriptions) {
        // Ohne Verbindung gibt es am Server nichts abzumelden.
        realtime.unsubscribeByTopicAndListener(topic, listener).catch(() => undefined);
      }
    };
    realtime.onDisconnect = handlers.disconnected;
    try {
      await Promise.all(
        subscriptions.map(({ topic, listener }) => realtime.subscribe(topic, listener)),
      );
    } catch (error) {
      unsubscribe();
      throw error;
    }
    return unsubscribe;
  }

  private toCharacterCard(record: RecordModel): CharacterCard {
    const card = record.expand!['card'] as RecordModel;
    const area = record.expand!['equipment_area'] as RecordModel;
    return {
      id: record.id,
      created: record['created'],
      quantity: record['quantity'],
      card: {
        id: card.id,
        name: card['name'],
        description: card['description'],
        typeName: card.expand?.['card_type']?.['name'] ?? '',
        smallPicture: this.getPictureUrl(card, 'small_picture'),
        frontPicture: this.getPictureUrl(card, 'card_front_picture'),
        backPicture: this.getPictureUrl(card, 'card_back_picture'),
        sets_base_attributes: card['sets_base_attributes'],
        attributes: card['attributes'],
        attributes_modifiers: card['attributes_modifiers'],
      },
      equipment_area: { id: area.id, cards_take_effect: area['cards_take_effect'] },
    };
  }

  private getPictureUrl(record: RecordModel, field: string): string {
    const picture = record.expand?.[field] as RecordModel | undefined;
    return picture ? this.client.files.getURL(picture, picture['picture']) : '';
  }
}
