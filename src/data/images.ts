// Bundled pictures from the Figma prototype. Saved meals have no photo yet (decision 5),
// so these only appear on the sample meals and as food thumbnails.

import type { SampleImageKey } from '@/src/types/app';

export const SAMPLE_MEAL_IMAGES: Record<SampleImageKey, number> = {
  nasi_kerabu: require('@/assets/figma/meal-nasi-kerabu.png'),
  nasi_lemak: require('@/assets/figma/meal-nasi-lemak.png'),
  nasi_campur: require('@/assets/figma/meal-nasi-campur.png'),
  rice_egg: require('@/assets/figma/meal-rice-egg.png'),
  plain_rice: require('@/assets/figma/meal-plain-rice.png'),
};

/** Thumbnails for food rows, by food_key. Foods without one show the sage placeholder. */
export const FOOD_IMAGES: Record<string, number> = {
  white_rice: require('@/assets/figma/food-rice.png'),
  boiled_egg: require('@/assets/figma/food-egg.png'),
  fried_egg: require('@/assets/figma/food-egg.png'),
  fried_anchovies: require('@/assets/figma/food-anchovies.png'),
  roasted_peanuts: require('@/assets/figma/food-peanuts.png'),
};

export const IMAGES = {
  hero: require('@/assets/figma/hero-photo.jpg') as number,
  plate: require('@/assets/figma/plate.png') as number,
  plateSmall: require('@/assets/figma/plate-small.png') as number,
  galleryThumb: require('@/assets/figma/thumbnail.png') as number,
};
