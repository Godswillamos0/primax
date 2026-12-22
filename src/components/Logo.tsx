import { cn } from '@/lib/utils';

const MARK_PATH =
  'M606 706H1155C1339 706 1487 854.5 1487 1038C1487 1220 1339 1368.5 1155 1368.5C1082 1368.5 1013 1346 951 1299L790 1178L782 1172V1368.5H606C605 1355 605 1345 605 1330V1138C605 1046 676 976 767 976C801 976 834 988 863 1010C929 1059.5 994 1109 1060 1158C1089 1180.5 1121 1192 1155 1192C1241 1192 1311 1120 1311 1038C1311 956 1245 882 1150 882H606Z';

/** The Primax mark on its own. Inherits the current text colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="605 706 882 662.5" className={cn('h-5 w-auto fill-current', className)} aria-hidden="true">
      <path d={MARK_PATH} />
    </svg>
  );
}

export function Logo({ onClick, className }: { onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Primax home"
      className={cn('flex items-center gap-2.5 rounded-md', className)}
    >
      <LogoMark className="h-6 text-primary" />
      <span className="text-xl font-bold tracking-tight text-foreground">Primax</span>
    </button>
  );
}
