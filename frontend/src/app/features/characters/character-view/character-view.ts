// ========================================================================================
//  Beschreibung:
//
//  - Anzeigebereich eines Charakters: Name, Porträt, Endwerte und Kartenbereiche.
//========================================================================================

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { ResizeHandle } from '../../../shared/resize-handle/resize-handle';
import { AreaPlace } from '../area-place';
import { buildAreaViews } from '../build-area-views';
import { calculateAttributes } from '../calculate-attributes';
import { CardArea } from '../card-area/card-area';
import { CardDetails } from '../card-details/card-details';
import { Character } from '../character';
import { CharacterCard } from '../character-card';
import { CharacterPageStorage } from '../character-page-storage';
import { EquipmentArea } from '../equipment-area';
import { FinalValues } from '../final-values/final-values';
import { PageSection } from '../page-section';

const BODY_PLACES: readonly AreaPlace[] = ['head', 'left-hand', 'right-hand', 'clothes', 'shoes'];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardArea, CardDetails, FinalValues, ResizeHandle],
  selector: 'app-character-view',
  styleUrl: './character-view.scss',
  templateUrl: './character-view.html',
})
export class CharacterView {
  protected readonly storage = inject(CharacterPageStorage);

  readonly character = input.required<Character>();
  readonly areas = input.required<readonly EquipmentArea[]>();
  readonly cards = input.required<readonly CharacterCard[]>();
  readonly hiddenSections = input<ReadonlySet<PageSection>>(new Set());
  readonly highlighted = input<ReadonlySet<string>>(new Set());

  protected readonly profileWidth = signal(this.storage.loadProfileWidth());
  protected readonly attributes = computed(() => calculateAttributes(this.cards()));
  private readonly areaViews = computed(() => buildAreaViews(this.areas(), this.cards()));
  protected readonly bodyAreas = computed(() =>
    this.areaViews().filter((view) => BODY_PLACES.includes(view.place)),
  );
  protected readonly otherAreas = computed(() =>
    this.areaViews().filter((view) => view.place === 'other'),
  );
  protected readonly properties = computed(() => this.findVisibleArea('properties'));
  protected readonly backpack = computed(() => this.findVisibleArea('backpack'));
  protected readonly belt = computed(() => this.findVisibleArea('belt'));

  // Trägt der Charakter die Karte nicht mehr, schließt sich ihre Detailansicht.
  protected readonly openCard = linkedSignal<
    readonly CharacterCard[],
    CharacterCard['card'] | undefined
  >({
    source: this.cards,
    computation: (cards, previous) =>
      cards.find((entry) => entry.card.id === previous?.value?.id)?.card,
  });

  protected showDetails(cardId: string): void {
    this.openCard.set(this.cards().find((entry) => entry.card.id === cardId)?.card);
  }

  private findVisibleArea(section: PageSection & AreaPlace) {
    if (this.hiddenSections().has(section)) return undefined;
    return this.areaViews().find((view) => view.place === section);
  }
}
