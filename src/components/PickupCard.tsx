import React from 'react';
import { Card, Field, T } from '@/kit/ui';
import { cleanClock, cleanDelayMin, meetFor, pickupPlan } from '@/lib/meet';

/** Carte de prise en charge aéroport ou gare. L’heure de vol n’existe que si elle a été saisie. */
export function PickupCard({
  stop,
  value,
  onChange,
  scheduled = '',
  delay = '',
  onChangeScheduled,
  onChangeDelay,
  storedScheduled,
  storedDelay,
}: {
  stop: { label: string };
  value: string;
  onChange?: (next: string) => void;
  scheduled?: string;
  delay?: string;
  onChangeScheduled?: (next: string) => void;
  onChangeDelay?: (next: string) => void;
  storedScheduled?: string;
  storedDelay?: number;
}) {
  const meet = meetFor(stop);
  const flight = meet?.kind === 'flight';
  if (onChange) {
    if (!meet) return null;
  } else if (!meet && !value.trim() && !storedScheduled && storedDelay == null) return null;
  const label = meet?.refLabel ?? 'Référence enregistrée';
  const shown = value.trim();
  const shownPlan = onChange && flight ? pickupPlan(cleanClock(scheduled) ?? scheduled, cleanDelayMin(delay)) : flight || storedScheduled || storedDelay != null ? pickupPlan(storedScheduled, storedDelay) : null;
  return (
    <Card>
      <T v="caption" muted>
        Prise en charge
      </T>
      <T v="h3">{meet?.place.name ?? stop.label}</T>
      {meet ? (
        <T v="small" muted>
          {meet.place.sub}
        </T>
      ) : null}
      {onChange ? (
        <Field label={label} value={value} onChangeText={onChange} placeholder={meet?.placeholder} autoCapitalize="characters" autoCorrect={false} hint="Facultatif. Enregistré avec la course sur cet appareil." />
      ) : (
        <T accessibilityLabel={shown ? `${label} ${shown}` : `${label} non renseigné`}>{shown ? `${label} : ${shown}` : `${label} : non renseigné`}</T>
      )}
      {flight && onChangeScheduled && onChangeDelay ? (
        <>
          <Field label="Heure d’arrivée prévue" value={scheduled} onChangeText={onChangeScheduled} placeholder="HH:MM" autoCapitalize="none" hint="Saisie manuelle. Laisser vide si vous ne la connaissez pas." />
          <Field label="Retard (minutes)" value={delay} onChangeText={onChangeDelay} placeholder="Non récupéré" keyboardType="number-pad" hint="Saisie manuelle. Vide : aucun retard n’est ajouté." />
        </>
      ) : null}
      {shownPlan ? (
        <>
          <T v="h3">{shownPlan.headline}</T>
          <T v="small" muted>
            {shownPlan.detail}
          </T>
        </>
      ) : null}
    </Card>
  );
}
