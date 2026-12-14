import { Suspense } from 'react';
import TripApp from '@/components/TripApp';

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Memuat data trip...
        </div>
      }
    >
      <TripApp />
    </Suspense>
  );
}
