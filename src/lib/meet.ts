import { GENEVA_PLACES, type Place } from '@/data/places';

export type MeetKind = 'flight' | 'train';

export type MeetPoint = {
  kind: MeetKind;
  place: Place;
  refLabel: string;
  placeholder: string;
};

const KIND: Record<string, MeetKind> = { gva: 'flight', cornavin: 'train' };

/** GVA et Cornavin seulement, reconnus par le libellé exact du lieu public. */
export function meetFor(stop: { label: string } | null | undefined): MeetPoint | null {
  if (!stop?.label) return null;
  const place = GENEVA_PLACES.find((p) => p.name === stop.label && p.id in KIND);
  if (!place) return null;
  const kind = KIND[place.id];
  if (kind === 'flight') return { kind, place, refLabel: 'Numéro de vol', placeholder: 'LX 1234' };
  return { kind, place, refLabel: 'Numéro de train', placeholder: 'IC 712' };
}

/** Texte saisi, raccourci. Vide : rien à enregistrer. Aucun format de vol n’est imposé. */
export function cleanArrivalRef(raw: string): string | undefined {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text) return undefined;
  return text.slice(0, 24);
}

/** Enregistré seulement si le départ est GVA ou Cornavin et que le texte n’est pas vide. */
export function arrivalRefForBooking(stop: { label: string } | null, raw: string): string | undefined {
  if (!meetFor(stop)) return undefined;
  return cleanArrivalRef(raw);
}

export const NO_FLIGHT_API = 'Aucune API de vols n’est branchée. Le retard n’est pas récupéré : saisissez-le, ou laissez le champ vide.';

/** Heure saisie HH:MM. Invalide : rien n’est enregistré et rien n’est corrigé. */
export function cleanClock(raw: string): string | undefined {
  const text = raw.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match) return undefined;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return undefined;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Minutes de retard saisies. Vide : pas de zéro inventé. */
export function cleanDelayMin(raw: string): number | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  if (!/^\d{1,4}$/.test(text)) return undefined;
  const n = Number(text);
  if (n > 24 * 60) return undefined;
  return n;
}

function clockLabel(totalMin: number): string {
  const day = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
  return `${String(Math.floor(day / 60)).padStart(2, '0')}:${String(day % 60).padStart(2, '0')}`;
}

/** Prise en charge = heure saisie + retard saisi. Sans les deux, pas de calcul. */
export function pickupPlan(scheduled: string | undefined, delayMin: number | undefined): { headline: string; detail: string } {
  const clock = scheduled ? cleanClock(scheduled) : undefined;
  const delay = typeof delayMin === 'number' && Number.isFinite(delayMin) ? delayMin : undefined;
  if (clock && delay !== undefined) {
    const [h, m] = clock.split(':').map(Number);
    return {
      headline: `Prise en charge ${clockLabel(h * 60 + m + delay)}`,
      detail: `${clock} saisi + ${delay} min saisis. ${NO_FLIGHT_API}`,
    };
  }
  if (clock) return { headline: `Heure saisie ${clock}`, detail: `Retard non saisi, donc non ajouté. ${NO_FLIGHT_API}` };
  if (delay !== undefined) return { headline: `Retard saisi ${delay} min`, detail: `Heure d’arrivée non saisie : la prise en charge n’est pas calculée. ${NO_FLIGHT_API}` };
  return { headline: 'Horaire de prise en charge non calculé', detail: NO_FLIGHT_API };
}
