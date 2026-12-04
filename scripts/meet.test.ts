import assert from 'node:assert/strict';
import test from 'node:test';
import { GENEVA_PLACES } from '../src/data/places.ts';
import { announcedMaximum, estimate, CATEGORIES, fareBlockText, fareBreakdown } from '../src/lib/pricing.ts';
import { arrivalRefForBooking, cleanArrivalRef, cleanClock, cleanDelayMin, meetFor, NO_FLIGHT_API, pickupPlan } from '../src/lib/meet.ts';
import { fmtMoney } from '../src/kit/format.ts';

const gva = GENEVA_PLACES.find((p) => p.id === 'gva')!;
const corn = GENEVA_PLACES.find((p) => p.id === 'cornavin')!;
const nations = GENEVA_PLACES.find((p) => p.id === 'nations')!;

test('GVA et Cornavin ouvrent une prise en charge, les autres lieux non', () => {
  assert.equal(meetFor({ label: gva.name })?.kind, 'flight');
  assert.equal(meetFor({ label: corn.name })?.kind, 'train');
  assert.equal(meetFor({ label: nations.name }), null);
  assert.equal(meetFor({ label: 'Ma position' }), null);
  assert.equal(meetFor(null), null);
});

test('la référence vide n’est pas enregistrée, et seulement pour GVA ou Cornavin', () => {
  assert.equal(cleanArrivalRef('  lx   22  '), 'lx 22');
  assert.equal(cleanArrivalRef('   '), undefined);
  assert.equal(cleanArrivalRef('A'.repeat(40))?.length, 24);
  assert.equal(arrivalRefForBooking({ label: gva.name }, ' LX 22 '), 'LX 22');
  assert.equal(arrivalRefForBooking({ label: nations.name }, 'LX 22'), undefined);
  assert.equal(arrivalRefForBooking({ label: gva.name }, '  '), undefined);
});

test('le prix maximum annoncé est le prix déjà calculé, pas la borne haute', () => {
  const quote = estimate(gva, corn, CATEGORIES[0]);
  assert.equal(announcedMaximum(quote), quote.price);
  assert.notEqual(quote.high, quote.price);
  assert.ok(quote.price >= CATEGORIES[0].min);
});

test('le détail du prix somme exactement au plafond, écran et reçu', () => {
  const quote = estimate(gva, corn, CATEGORIES[0]);
  const fare = fareBreakdown(CATEGORIES[0], quote.km, quote.min, quote.price);
  const sum = Math.round(fare.lines.reduce((acc, line) => acc + line.amount, 0) * 100) / 100;
  assert.equal(sum, quote.price);
  assert.equal(fare.total, quote.price);
  const text = fareBlockText(CATEGORIES[0], quote.km, quote.min, quote.price, 'CHF');
  assert.equal(text.at(-1), `Prix maximum annoncé : ${fmtMoney(quote.price, 'CHF')}`);
  for (const line of fare.lines) assert.ok(text.includes(`${line.label} : ${fmtMoney(line.amount, 'CHF')}`));
  const lifted = fareBreakdown(CATEGORIES[0], 0.8, 4, CATEGORIES[0].min);
  const liftedSum = Math.round(lifted.lines.reduce((acc, line) => acc + line.amount, 0) * 100) / 100;
  assert.equal(liftedSum, CATEGORIES[0].min);
  assert.ok(lifted.lines.some((line) => line.label === 'Complément pour atteindre le plafond'));
});

test('l’heure de prise en charge n’existe que si elle est saisie', () => {
  assert.equal(cleanClock('9:05'), '09:05');
  assert.equal(cleanClock('25:00'), undefined);
  assert.equal(cleanDelayMin(''), undefined);
  assert.equal(cleanDelayMin('0'), 0);
  assert.equal(cleanDelayMin('20'), 20);
  const none = pickupPlan(undefined, undefined);
  assert.match(none.headline, /non calculé/);
  assert.equal(none.detail.includes(NO_FLIGHT_API), true);
  const clockOnly = pickupPlan('14:30', undefined);
  assert.match(clockOnly.detail, /non ajouté/);
  const both = pickupPlan('14:30', 40);
  assert.equal(both.headline, 'Prise en charge 15:10');
  const delayOnly = pickupPlan(undefined, 15);
  assert.match(delayOnly.detail, /n’est pas calculée/);
});
