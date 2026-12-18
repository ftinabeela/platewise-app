// Feedback for the PlateWise team: foods the detector missed, foods it got wrong, and foods people
// add that are not in our list. Written to Firestore "foodSuggestions" ONLY when a meal is saved
// (so a discarded scan sends nothing). Best-effort: if it fails, the meal still saves.
//
//   foodSuggestions/{auto id}
//     uid, mealId, nameRaw, nameNormalized, foodKey (or null), reason, size (or null),
//     imageLinked (true = the team may look at meals/{mealId}'s photo), confidence (or null), createdAt
//
// Users can create their own documents but cannot read any (see firestore.rules).

import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';

import { db } from '@/firebaseConfig';
import { normalizeFoodName } from '@/src/lib/customFood';
import type { ScanItem, SuggestionEvent } from '@/src/types/app';

/** The events that still apply to the final list of foods. */
export function liveEvents(events: SuggestionEvent[] | undefined, items: ScanItem[]): SuggestionEvent[] {
  if (!events) return [];
  const present = new Set(items.map((i) => i.item_id));
  // A food the user added and then removed again sends nothing. A removed detection stays (false_positive).
  return events.filter((e) => e.reason === 'false_positive' || present.has(e.itemId));
}

export async function saveSuggestions(args: {
  uid: string;
  mealId: string;
  events: SuggestionEvent[];
  items: ScanItem[];
  /** True only when the meal photo is stored and the user allowed it for custom foods. */
  imageLinked: boolean;
}): Promise<void> {
  const { uid, mealId, events, items, imageLinked } = args;
  if (events.length === 0) return;
  const batch = writeBatch(db);
  for (const e of events) {
    const item = items.find((i) => i.item_id === e.itemId);
    batch.set(doc(collection(db, 'foodSuggestions')), {
      uid,
      mealId,
      nameRaw: e.nameRaw,
      nameNormalized: normalizeFoodName(e.nameRaw),
      foodKey: e.foodKey,
      reason: e.reason,
      size: e.reason === 'not_in_list' ? (item?.size ?? null) : null,
      imageLinked,
      confidence: e.confidence,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
