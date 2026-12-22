import { Logo } from '@/components/Logo';
import type { ScreenId } from '@/types';

const LINKS: Array<{ label: string; screen: ScreenId }> = [
  { label: 'Cinema', screen: 'cinema' },
  { label: 'Scripts', screen: 'scripts' },
  { label: 'Creators', screen: 'creators' },
  { label: 'Launch a Project', screen: 'wizard' },
  { label: 'Creator Launchpad', screen: 'dashboard' },
];

export function Footer({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  return (
    <footer className="mt-24 border-t pb-20 lg:pb-0">
      <div className="container-page flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
        <Logo onClick={() => onNavigate('cinema')} />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-3 text-sm text-muted-foreground">
          {LINKS.map((l) => (
            <button key={l.screen} type="button" onClick={() => onNavigate(l.screen)} className="hover:text-foreground">
              {l.label}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}
