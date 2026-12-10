import type { ImageSourcePropType } from 'react-native';

const IMAGES = {
  mobility: require('../assets/images/activity-mobility.jpg'),
  walk: require('../assets/images/activity-walk.jpg'),
  hero: require('../assets/images/hero-morning.jpg'),
  bowl: require('../assets/images/nutrition-bowl.jpg'),
};

export function activityImage(category: string, environment?: string): ImageSourcePropType {
  if (category === 'mobility') return IMAGES.mobility;
  if (category === 'cardio' || environment === 'outdoor') return IMAGES.walk;
  return IMAGES.hero;
}

export const nutritionImage: ImageSourcePropType = IMAGES.bowl;
export const heroImage: ImageSourcePropType = IMAGES.hero;
