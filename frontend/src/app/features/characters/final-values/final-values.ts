// ========================================================================================
//  Beschreibung:
//
//  - Spalte mit den Endwerten der Attribute.
//========================================================================================

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Attribute } from '../attribute';
import { attributeKey } from '../find-changes';
import { formatAttributeValue } from '../format-attribute-value';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-final-values',
  styleUrl: './final-values.scss',
  templateUrl: './final-values.html',
})
export class FinalValues {
  readonly attributes = input.required<readonly Attribute[]>();
  readonly highlighted = input<ReadonlySet<string>>(new Set());

  protected readonly rows = computed(() =>
    this.attributes().map(({ name, value }) => ({
      key: attributeKey(name),
      name,
      text: formatAttributeValue(value),
    })),
  );
}
