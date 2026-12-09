import { LoadingView } from '@/components';

// The route guard in app/_layout.tsx redirects from here once auth state is known.
export default function Index() {
  return <LoadingView />;
}
