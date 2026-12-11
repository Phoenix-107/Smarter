import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';

export const DEMO_USER_ID = 'usr_maya_demo';
export const DEMO_USER_EMAIL = 'maya@bangobie.app';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  const activityCount = await prisma.activity.count();
  if (activityCount === 0) {
    await prisma.activity.createMany({
      data: [
        {
          id: 'act_morning_mobility',
          title: 'Seated & Standing Spine Mobility Flow',
          category: 'mobility',
          environment: 'home',
          requiredEquipment: ['mat'],
          contraindications: [],
          durationMinutes: 12,
          intensity: 'low',
          caloriesEstimate: 45,
          instructions: [
            'Sit tall on your mat and take 4 slow nasal breaths, expanding your ribs laterally.',
            'Perform 8 gentle seated cat-cow spinal waves, moving smoothly with each exhale.',
            'Transition to a slow thoracic twist on each side, holding for 20 seconds without straining.',
            'Stand slowly and finish with 6 overhead shoulder sweeps and calf raises.',
          ],
          benefitSummary: 'Relieves morning stiffness in the lower back and shoulders without joint impact.',
          imageUrl: null,
        },
        {
          id: 'act_brisk_park_walk',
          title: 'Brisk Neighborhood & Park Walk',
          category: 'cardio',
          environment: 'outdoor',
          requiredEquipment: ['none'],
          contraindications: ['severe_ankle_injury'],
          durationMinutes: 25,
          intensity: 'moderate',
          caloriesEstimate: 140,
          instructions: [
            'Start with 3 minutes at a relaxed conversational pace to warm up your ankles and hips.',
            'Increase to a brisk stride where you can speak in short sentences for 18 minutes.',
            'Slow your cadence during the final 4 minutes and let your shoulders drop.',
          ],
          benefitSummary: 'Boosts aerobic stamina, midday alertness, and outdoor light exposure.',
          imageUrl: null,
        },
        {
          id: 'act_desk_reset',
          title: 'Midday Desk Posture & Neck Reset',
          category: 'mindfulness',
          environment: 'office',
          requiredEquipment: ['none'],
          contraindications: [],
          durationMinutes: 8,
          intensity: 'low',
          caloriesEstimate: 20,
          instructions: [
            'Stand beside your chair and interlace fingers behind your back to open the chest for 20 seconds.',
            'Perform 5 slow chin tucks to release forward-head tension.',
            'Do 6 gentle standing hip hinges with soft knees.',
            'Close your eyes for 90 seconds of 4-6 paced breathing (4s inhale, 6s exhale).',
          ],
          benefitSummary: 'Counters prolonged sitting posture and lowers afternoon mental fatigue.',
          imageUrl: null,
        },
        {
          id: 'act_resistance_band_strength',
          title: 'Low-Impact Resistance Band Circuit',
          category: 'strength',
          environment: 'home',
          requiredEquipment: ['resistance_bands', 'mat'],
          contraindications: ['shoulder_impingement'],
          durationMinutes: 20,
          intensity: 'moderate',
          caloriesEstimate: 130,
          instructions: [
            'Warm up for 2 minutes with arm circles and marching in place.',
            'Complete 2 rounds of 12 band pull-aparts, 12 seated rows, and 10 glute bridges.',
            'Rest 45 seconds between exercises and keep your core gently braced.',
            'Finish with 2 minutes of hamstring and chest stretching.',
          ],
          benefitSummary: 'Builds upper-back and posterior chain strength with controlled joint loading.',
          imageUrl: null,
        },
        {
          id: 'act_knee_friendly_core',
          title: 'Knee-Friendly Core & Balance Stability',
          category: 'strength',
          environment: 'home',
          requiredEquipment: ['mat'],
          contraindications: [],
          durationMinutes: 15,
          intensity: 'moderate',
          caloriesEstimate: 85,
          instructions: [
            'Lie supine with knees bent and practice 8 dead-bug alternating heel taps.',
            'Roll onto your side for 10 clam-shells per side to stabilize the hips.',
            'Finish with 30-second supported forearm planks (knees down if preferred), 3 sets.',
          ],
          benefitSummary: 'Strengthens deep core stabilizers while keeping zero pressure on knees.',
          imageUrl: null,
        },
        {
          id: 'act_dumbbell_intervals',
          title: 'Full-Body Dumbbell Conditioning',
          category: 'strength',
          environment: 'gym',
          requiredEquipment: ['dumbbells'],
          contraindications: ['knee_pain', 'lower_back_pain'],
          durationMinutes: 30,
          intensity: 'vigorous',
          caloriesEstimate: 240,
          instructions: [
            'Warm up for 5 minutes with bodyweight squats and scapular push-ups.',
            'Perform 3 rounds of 10 goblet squats, 10 overhead presses, and 12 bent-over rows.',
            'Rest 60 seconds between rounds and cool down with light stretching.',
          ],
          benefitSummary: 'Develops muscular endurance and metabolic conditioning in a gym setting.',
          imageUrl: null,
        },
        {
          id: 'act_evening_wind_down',
          title: 'Evening Parasympathetic Wind-Down & Stretch',
          category: 'mindfulness',
          environment: 'home',
          requiredEquipment: ['none'],
          contraindications: [],
          durationMinutes: 10,
          intensity: 'low',
          caloriesEstimate: 25,
          instructions: [
            'Dim overhead lights and silence non-essential notifications.',
            'Sit comfortably and practice 5 minutes of physiological sighs or 4-7-8 breathing.',
            'Finish with 4 minutes of legs-up-the-wall or gentle child pose breathing.',
          ],
          benefitSummary: 'Signals your nervous system to transition smoothly toward restorative sleep.',
          imageUrl: null,
        },
        {
          id: 'act_hill_tempo_run',
          title: 'Outdoor Tempo Intervals',
          category: 'cardio',
          environment: 'outdoor',
          requiredEquipment: ['none'],
          contraindications: ['knee_pain', 'ankle_injury', 'high_blood_pressure_uncontrolled'],
          durationMinutes: 28,
          intensity: 'vigorous',
          caloriesEstimate: 290,
          instructions: [
            'Jog lightly for 6 minutes to prepare calves and cardiovascular system.',
            'Alternate 4 x 3 minutes at steady tempo effort with 2 minutes easy walking.',
            'Cool down with 4 minutes of gentle walking.',
          ],
          benefitSummary: 'Improves VO2 max and cardiovascular endurance for high-readiness days.',
          imageUrl: null,
        },
      ],
    });
  }

  const foodCount = await prisma.food.count();
  if (foodCount === 0) {
    await prisma.food.createMany({
      data: [
        { id: 'food_oats_berries', name: 'Steel-Cut Oats with Blueberries & Chia', category: 'breakfast', servingLabel: '1 bowl (280g)', calories: 340, proteinG: 11, carbsG: 52, fatG: 9, fiberG: 9.5, tags: ['whole_grain', 'high_fiber', 'vegetarian'] },
        { id: 'food_greek_yogurt_nuts', name: 'Plain Greek Yogurt with Walnuts', category: 'breakfast', servingLabel: '1 cup (200g)', calories: 260, proteinG: 20, carbsG: 11, fatG: 15, fiberG: 2.0, tags: ['high_protein', 'vegetarian'] },
        { id: 'food_eggs_spinach', name: 'Two Poached Eggs & Sauteed Spinach Toast', category: 'breakfast', servingLabel: '1 plate', calories: 350, proteinG: 21, carbsG: 24, fatG: 18, fiberG: 4.5, tags: ['high_protein', 'vegetarian'] },
        { id: 'food_salmon_quinoa_bowl', name: 'Grilled Salmon, Quinoa & Greens Bowl', category: 'lunch', servingLabel: '1 bowl (420g)', calories: 540, proteinG: 38, carbsG: 44, fatG: 22, fiberG: 8.0, tags: ['omega_3', 'balanced', 'gluten_free'] },
        { id: 'food_chickpea_med_salad', name: 'Mediterranean Chickpea & Feta Salad', category: 'lunch', servingLabel: '1 large bowl', calories: 430, proteinG: 17, carbsG: 48, fatG: 18, fiberG: 11.0, tags: ['high_fiber', 'vegetarian'] },
        { id: 'food_chicken_sweet_potato', name: 'Herb Roast Chicken, Sweet Potato & Broccoli', category: 'dinner', servingLabel: '1 plate', calories: 490, proteinG: 42, carbsG: 41, fatG: 14, fiberG: 7.5, tags: ['high_protein', 'balanced', 'gluten_free'] },
        { id: 'food_lentil_veggie_stew', name: 'Spiced Red Lentil & Vegetable Stew', category: 'dinner', servingLabel: '1.5 cups', calories: 380, proteinG: 20, carbsG: 56, fatG: 7, fiberG: 13.0, tags: ['plant_based', 'high_fiber', 'vegan'] },
        { id: 'food_apple_almond_butter', name: 'Crisp Apple & Almond Butter', category: 'snack', servingLabel: '1 apple + 1 tbsp', calories: 190, proteinG: 4, carbsG: 24, fatG: 9, fiberG: 5.0, tags: ['whole_food', 'plant_based'] },
        { id: 'food_hummus_veggies', name: 'Roasted Garlic Hummus & Cucumber Sticks', category: 'snack', servingLabel: '1/3 cup + veggies', calories: 165, proteinG: 6, carbsG: 17, fatG: 8, fiberG: 4.5, tags: ['plant_based', 'vegan'] },
        { id: 'food_matcha_latte_oat', name: 'Unsweetened Oat Milk Matcha', category: 'drink', servingLabel: '1 mug (300ml)', calories: 110, proteinG: 3, carbsG: 14, fatG: 4, fiberG: 1.5, tags: ['low_sugar', 'plant_based'] },
        { id: 'food_berry_protein_smoothie', name: 'Berry Kefir & Flax Recovery Smoothie', category: 'drink', servingLabel: '1 glass (350ml)', calories: 245, proteinG: 18, carbsG: 29, fatG: 6, fiberG: 5.5, tags: ['probiotic', 'balanced'] },
        { id: 'food_pastry_iced_coffee', name: 'Butter Croissant & Sweetened Iced Latte', category: 'snack', servingLabel: '1 pastry + 1 drink', calories: 480, proteinG: 9, carbsG: 56, fatG: 24, fiberG: 2.0, tags: ['refined_carb', 'added_sugar'] },
      ],
    });
  }

  const ksCount = await prisma.knowledgeSource.count();
  if (ksCount === 0) {
    await prisma.knowledgeSource.createMany({
      data: [
        {
          id: 'ks_who_movement',
          topic: 'Physical Activity',
          title: 'Global Guidelines on Physical Activity & Sedentary Behavior',
          organization: 'World Health Organization (WHO)',
          summary: 'Adults benefit from 150–300 minutes of moderate-intensity aerobic activity weekly plus muscle-strengthening work on 2 or more days, while breaking up long sedentary bouts.',
          guidancePoints: [
            'Short 10–15 minute movement bouts count meaningfully toward weekly totals.',
            'People with joint sensitivity benefit from low-impact mobility, walking, and controlled resistance.',
            'Replacing prolonged sitting with light movement lowers cardiometabolic strain.',
          ],
          keywords: ['exercise', 'walking', 'sedentary', 'mobility', 'activity', 'stiffness', 'back', 'knee', 'strength'],
        },
        {
          id: 'ks_sleep_hygiene',
          topic: 'Sleep & Recovery',
          title: 'Healthy Sleep Duration & Circadian Consistency Guidance',
          organization: 'National Sleep Foundation / CDC',
          summary: 'Most adults require 7–9 hours of regular sleep per night; consistent wake times and wind-down routines improve sleep efficiency and next-day energy.',
          guidancePoints: [
            'Keep wake and sleep schedules within a 30–60 minute window across weekdays and weekends.',
            'Dim bright screens and shift to calming breathwork 45 minutes before bed.',
            'Daylight exposure and morning movement reinforce circadian alertness.',
          ],
          keywords: ['sleep', 'insomnia', 'tired', 'fatigue', 'bedtime', 'wake', 'rest', 'recovery', 'evening'],
        },
        {
          id: 'ks_balanced_nutrition',
          topic: 'Nutrition & Hydration',
          title: 'Balanced Plate & Fiber-Forward Eating Principles',
          organization: 'Harvard T.H. Chan Healthy Eating Plate',
          summary: 'Center meals around colorful vegetables, intact whole grains, diverse lean or plant proteins, and healthy unsaturated fats while moderating ultra-processed sugars.',
          guidancePoints: [
            'Aim for 25–35g of dietary fiber daily from oats, legumes, vegetables, and whole fruit.',
            'Pair carbohydrates with protein or healthy fat to stabilize afternoon energy.',
            'Maintain steady hydration throughout waking hours rather than catching up late at night.',
          ],
          keywords: ['food', 'meal', 'nutrition', 'protein', 'fiber', 'calories', 'hungry', 'sugar', 'hydration', 'water', 'diet'],
        },
        {
          id: 'ks_stress_breathwork',
          topic: 'Mental Wellness & Stress',
          title: 'Evidence-Informed Stress Regulation & Paced Breathing',
          organization: 'American Psychological Association (APA)',
          summary: 'Slow exhalation-weighted breathing (such as 4-second inhale, 6-second exhale) and brief outdoor walks help down-regulate acute stress responses.',
          guidancePoints: [
            '2–5 minutes of slow paced breathing lowers physiological arousal during busy workdays.',
            'Notice patterns linking poor sleep and skipped movement to higher perceived stress.',
            'Seek licensed medical or mental health support for persistent distress.',
          ],
          keywords: ['stress', 'anxiety', 'mood', 'overwhelmed', 'breath', 'breathing', 'calm', 'mental', 'focus'],
        },
        {
          id: 'ks_vitals_awareness',
          topic: 'Vital Measurements',
          title: 'Understanding Self-Tracked Blood Pressure & Resting Heart Rate',
          organization: 'American Heart Association (AHA) Educational Reference',
          summary: 'Home blood pressure and resting heart rate logs help track longitudinal lifestyle trends over weeks, though single readings never replace clinical evaluation.',
          guidancePoints: [
            'Measure blood pressure seated quietly for 5 minutes with feet flat and cuff at heart level.',
            'Typical resting heart rate for adults ranges from 60–100 bpm; trends matter more than one reading.',
            'Apps cannot diagnose hypertension or prescribe medication—share persistent elevated readings with a clinician.',
          ],
          keywords: ['blood pressure', 'bp', 'heart rate', 'pulse', 'weight', 'vitals', 'hypertension', 'diagnosis', 'medication'],
        },
      ],
    });
  }

  const existingDemo = await prisma.user.findUnique({ where: { id: DEMO_USER_ID }, select: { id: true } });
  if (!existingDemo) {
    const now = new Date();
    const daysAgo = (days: number, hour = 9, minute = 0) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      d.setHours(hour, minute, 0, 0);
      return d;
    };
    const todayDateStr = now.toISOString().slice(0, 10);

    await prisma.user.create({
      data: {
        id: DEMO_USER_ID,
        email: DEMO_USER_EMAIL,
        passwordHash: hashPassword(`demo-bangobie-${DEMO_USER_ID}-2026`),
        fullName: 'Maya Lin',
        age: 32,
        isDemo: true,
        createdAt: daysAgo(14),
        wellnessProfile: {
          create: {
            id: 'wp_maya_demo',
            primaryGoal: 'Improve daily energy, posture mobility & sleep consistency',
            activityLevel: 'moderate',
            availableEnvironments: ['home', 'outdoor', 'office'],
            availableEquipment: ['mat', 'resistance_bands'],
            physicalLimitations: ['knee_pain'],
            dietaryPreferences: ['high_fiber', 'pescatarian_friendly'],
            dailyCalorieTarget: 2050,
            notificationEnabled: true,
            quietHoursStart: '22:00',
            quietHoursEnd: '07:00',
            reminderCategories: ['exercise', 'hydration', 'sleep', 'posture'],
            onboardingCompleted: true,
            updatedAt: daysAgo(2),
          },
        },
        dailyRoutine: {
          create: {
            id: 'dr_maya_demo',
            wakeTime: '07:00',
            sleepTime: '22:45',
            workScheduleType: 'hybrid_desk',
            availableWindows: [
              { id: 'win_morning', label: 'Morning Energizer', start: '07:20', end: '07:50', preferredEnvironment: 'home' },
              { id: 'win_midday', label: 'Midday Break', start: '12:30', end: '13:15', preferredEnvironment: 'outdoor' },
              { id: 'win_evening', label: 'Evening Reset', start: '19:30', end: '20:15', preferredEnvironment: 'home' },
            ],
            updatedAt: daysAgo(2),
          },
        },
      },
    });

    await prisma.recommendation.createMany({
      data: [
        {
          id: 'rec_maya_1',
          userId: DEMO_USER_ID,
          activityId: 'act_morning_mobility',
          scheduledWindow: '07:20 - 07:50',
          targetDate: todayDateStr,
          reason: 'You logged 6.3 hours of sleep last night and reported mild back stiffness. This knee-safe home mobility flow wakes up your spine gently without joint load.',
          instructions: [
            'Sit tall on your mat and take 4 slow nasal breaths, expanding your ribs laterally.',
            'Perform 8 gentle seated cat-cow spinal waves, moving smoothly with each exhale.',
            'Transition to a slow thoracic twist on each side, holding for 20 seconds without straining.',
            'Stand slowly and finish with 6 overhead shoulder sweeps and calf raises.',
          ],
          durationMinutes: 12,
          status: 'pending',
          adaptationNote: 'Adapted to avoid knee loading using your home yoga mat.',
          createdAt: daysAgo(0, 6, 30),
          updatedAt: daysAgo(0, 6, 30),
        },
        {
          id: 'rec_maya_2',
          userId: DEMO_USER_ID,
          activityId: 'act_brisk_park_walk',
          scheduledWindow: '12:30 - 13:15',
          targetDate: todayDateStr,
          reason: 'Fits cleanly into your Midday Break window. Outdoor daylight and a brisk 25-minute walk help offset afternoon energy dips after shorter sleep.',
          instructions: [
            'Start with 3 minutes at a relaxed conversational pace to warm up your ankles and hips.',
            'Increase to a brisk stride where you can speak in short sentences for 18 minutes.',
            'Slow your cadence during the final 4 minutes and let your shoulders drop.',
          ],
          durationMinutes: 25,
          status: 'pending',
          adaptationNote: 'Low-impact outdoor cardio aligned with your midday outdoor window.',
          createdAt: daysAgo(0, 6, 30),
          updatedAt: daysAgo(0, 6, 30),
        },
        {
          id: 'rec_maya_3',
          userId: DEMO_USER_ID,
          activityId: 'act_evening_wind_down',
          scheduledWindow: '19:30 - 20:15',
          targetDate: todayDateStr,
          reason: 'Two evening meals and late screen time have coincided with shorter sleep this week. A 10-minute wind-down protects tonight’s recovery.',
          instructions: [
            'Dim overhead lights and silence non-essential notifications.',
            'Sit comfortably and practice 5 minutes of physiological sighs or 4-7-8 breathing.',
            'Finish with 4 minutes of legs-up-the-wall or gentle child pose breathing.',
          ],
          durationMinutes: 10,
          status: 'pending',
          adaptationNote: 'Scheduled before your 22:00 quiet hours begin.',
          createdAt: daysAgo(0, 6, 30),
          updatedAt: daysAgo(0, 6, 30),
        },
      ],
    });

    await prisma.activityLog.createMany({
      data: [
        { id: 'alog_1', userId: DEMO_USER_ID, activityId: 'act_morning_mobility', status: 'completed', durationMinutes: 12, perceivedEffort: 2, notes: 'Felt looser after desk day', loggedAt: daysAgo(1, 7, 45) },
        { id: 'alog_2', userId: DEMO_USER_ID, activityId: 'act_brisk_park_walk', status: 'completed', durationMinutes: 25, perceivedEffort: 3, notes: 'Sunny loop around the park', loggedAt: daysAgo(2, 12, 55) },
        { id: 'alog_3', userId: DEMO_USER_ID, activityId: 'act_desk_reset', status: 'skipped', durationMinutes: 8, perceivedEffort: null, notes: 'Back-to-back afternoon calls', loggedAt: daysAgo(2, 15, 20) },
        { id: 'alog_4', userId: DEMO_USER_ID, activityId: 'act_knee_friendly_core', status: 'completed', durationMinutes: 15, perceivedEffort: 3, notes: 'No knee discomfort at all', loggedAt: daysAgo(3, 19, 45) },
        { id: 'alog_5', userId: DEMO_USER_ID, activityId: 'act_brisk_park_walk', status: 'completed', durationMinutes: 25, perceivedEffort: 3, notes: 'Great energy lift', loggedAt: daysAgo(4, 12, 45) },
        { id: 'alog_6', userId: DEMO_USER_ID, activityId: 'act_evening_wind_down', status: 'completed', durationMinutes: 10, perceivedEffort: 1, notes: 'Fell asleep faster', loggedAt: daysAgo(5, 21, 15) },
      ],
    });

    await prisma.mealLog.createMany({
      data: [
        {
          id: 'meal_1',
          userId: DEMO_USER_ID,
          mealType: 'breakfast',
          items: [{ foodId: 'food_oats_berries', name: 'Steel-Cut Oats with Blueberries & Chia', servings: 1 }],
          totalCalories: 340,
          totalProteinG: 11,
          totalCarbsG: 52,
          totalFatG: 9,
          totalFiberG: 9.5,
          feedbackSummary: 'Strong start: 9.5g of fiber slows morning glucose rise; consider adding a protein-rich side like Greek yogurt if hunger returns before lunch.',
          loggedAt: daysAgo(0, 8, 10),
        },
        {
          id: 'meal_2',
          userId: DEMO_USER_ID,
          mealType: 'lunch',
          items: [{ foodId: 'food_salmon_quinoa_bowl', name: 'Grilled Salmon, Quinoa & Greens Bowl', servings: 1 }],
          totalCalories: 540,
          totalProteinG: 38,
          totalCarbsG: 44,
          totalFatG: 22,
          totalFiberG: 8.0,
          feedbackSummary: 'Well-balanced plate: 38g protein with omega-3 fats and 8g fiber supports steady afternoon focus and muscle recovery.',
          loggedAt: daysAgo(0, 13, 25),
        },
        {
          id: 'meal_3',
          userId: DEMO_USER_ID,
          mealType: 'snack',
          items: [{ foodId: 'food_pastry_iced_coffee', name: 'Butter Croissant & Sweetened Iced Latte', servings: 1 }],
          totalCalories: 480,
          totalProteinG: 9,
          totalCarbsG: 56,
          totalFatG: 24,
          totalFiberG: 2.0,
          feedbackSummary: 'Habit pattern note: refined pastry + sweetened coffee late in the afternoon can cause a blood-sugar dip and disrupt sleep onset.',
          loggedAt: daysAgo(1, 16, 15),
        },
      ],
    });

    await prisma.vitalRecord.createMany({
      data: [
        { id: 'vit_1', userId: DEMO_USER_ID, systolicBp: 118, diastolicBp: 76, heartRate: 66, weightKg: 64.2, hydrationMl: 1650, notes: 'Morning resting check before coffee', recordedAt: daysAgo(0, 7, 15) },
        { id: 'vit_2', userId: DEMO_USER_ID, systolicBp: 121, diastolicBp: 78, heartRate: 69, weightKg: 64.4, hydrationMl: 1900, notes: 'After light evening stretch', recordedAt: daysAgo(2, 20, 10) },
        { id: 'vit_3', userId: DEMO_USER_ID, systolicBp: 122, diastolicBp: 79, heartRate: 71, weightKg: 64.6, hydrationMl: 1400, notes: 'Busy travel day', recordedAt: daysAgo(5, 8, 30) },
      ],
    });

    await prisma.sleepLog.createMany({
      data: [
        { id: 'slp_1', userId: DEMO_USER_ID, durationHours: 6.3, qualityRating: 3, bedtime: '00:20', wakeTime: '06:40', notes: 'Late screens and afternoon latte', loggedAt: daysAgo(0, 7, 5) },
        { id: 'slp_2', userId: DEMO_USER_ID, durationHours: 7.6, qualityRating: 4, bedtime: '22:55', wakeTime: '06:35', notes: 'Restorative sleep after wind-down', loggedAt: daysAgo(1, 7, 5) },
        { id: 'slp_3', userId: DEMO_USER_ID, durationHours: 7.2, qualityRating: 4, bedtime: '23:15', wakeTime: '06:30', notes: 'Woke up once briefly', loggedAt: daysAgo(2, 7, 5) },
        { id: 'slp_4', userId: DEMO_USER_ID, durationHours: 6.8, qualityRating: 3, bedtime: '23:45', wakeTime: '06:35', notes: 'Slight neck stiffness', loggedAt: daysAgo(3, 7, 5) },
      ],
    });

    await prisma.moodLog.createMany({
      data: [
        { id: 'mood_1', userId: DEMO_USER_ID, moodScore: 4, stressLevel: 3, energyLevel: 3, reflection: 'Calm morning, mild deadline pressure', loggedAt: daysAgo(0, 9, 0) },
        { id: 'mood_2', userId: DEMO_USER_ID, moodScore: 4, stressLevel: 2, energyLevel: 4, reflection: 'Felt refreshed after park walk', loggedAt: daysAgo(1, 14, 0) },
        { id: 'mood_3', userId: DEMO_USER_ID, moodScore: 3, stressLevel: 4, energyLevel: 2, reflection: 'Skipped midday break due to meetings', loggedAt: daysAgo(2, 17, 0) },
      ],
    });

    await prisma.chatSession.create({
      data: {
        id: 'chat_maya_1',
        userId: DEMO_USER_ID,
        title: 'Sleep & Midday Movement Balance',
        createdAt: daysAgo(1, 18, 0),
        updatedAt: daysAgo(0, 9, 15),
        messages: {
          create: {
            id: 'msg_maya_1',
            userId: DEMO_USER_ID,
            role: 'assistant',
            content:
              'Good morning, Maya. Looking at your recent logs, your sleep dipped to 6.3 hours last night after an afternoon sweetened iced latte, while your morning mobility sessions have helped your stiffness. Today I kept your morning flow to 12 minutes at home with zero knee loading, and lined up a brisk 25-minute park walk for your 12:30 PM break. How is your energy feeling right now?',
            citations: [
              { id: 'ks_sleep_hygiene', title: 'Healthy Sleep Duration & Circadian Consistency Guidance', organization: 'National Sleep Foundation / CDC' },
              { id: 'ks_who_movement', title: 'Global Guidelines on Physical Activity & Sedentary Behavior', organization: 'World Health Organization (WHO)' },
            ],
            safetyNotice: 'Wellness coaching supports daily habits and does not provide medical diagnoses or medication advice.',
            createdAt: daysAgo(0, 9, 15),
          },
        },
      },
    });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedDatabase(prisma)
    .then(() => {
      console.log('Seed completed.');
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
