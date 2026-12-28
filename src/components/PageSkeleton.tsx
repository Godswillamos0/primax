import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

/** Shape of the page while its data or code is on the way. */
export function PageSkeleton({ hero = false }: { hero?: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div aria-busy="true">
      <p role="status" className={slow ? 'fixed bottom-24 left-1/2 z-40 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border bg-popover px-4 py-3 text-center text-sm lg:bottom-8' : 'sr-only'}>
        {slow ? 'Still loading. The first visit after a quiet spell can take up to 30 seconds.' : 'Loading'}
      </p>
      {hero ? (
        <div className="flex min-h-[640px] flex-col justify-end bg-card lg:h-[86vh] lg:max-h-[860px]">
          <div className="container-page pb-24">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="mt-6 h-14 w-full max-w-2xl sm:h-20" />
            <Skeleton className="mt-6 h-5 w-full max-w-lg" />
            <Skeleton className="mt-3 h-5 w-2/3 max-w-sm" />
            <Skeleton className="mt-9 h-12 w-40" />
          </div>
        </div>
      ) : (
        <div className="container-page pt-28 lg:pt-36">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-5 h-14 w-full max-w-2xl sm:h-20" />
          <Skeleton className="mt-6 h-5 w-full max-w-lg" />
        </div>
      )}
      <div className="container-page mt-16 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-6 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="aspect-[2/3] rounded-lg" />
        ))}
      </div>
    </div>
  );
}
