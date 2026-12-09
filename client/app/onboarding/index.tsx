import { Screen } from '@/components';
import { OnboardingWizard } from '@/features/profile';

export default function OnboardingScreen() {
  return (
    <Screen safeTop>
      <OnboardingWizard />
    </Screen>
  );
}
