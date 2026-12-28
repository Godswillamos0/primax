import type { Creator, Film, ScreenId, ScriptItem } from '@/types';

export interface AppRoute {
  screen: ScreenId;
  filmId?: string;
  scriptId?: string;
  creatorId?: string;
  toolFilter?: string | null;
}

export interface RouteOptions {
  creatorId?: string;
  filmId?: string;
  scriptId?: string;
  toolFilter?: string | null;
}

function decodeSegment(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return '';
  }
}

export function resolveRoute(
  pathname: string,
  search: string,
  films: Film[],
  scripts: ScriptItem[],
  creators: Creator[],
): AppRoute {
  const segments = pathname.split('/').filter(Boolean).map(decodeSegment);
  const toolFilter = new URLSearchParams(search).get('tool');

  if (!segments.length) return { screen: 'cinema', toolFilter };
  if (segments.length === 1 && segments[0] === 'scripts') return { screen: 'scripts' };
  if (segments.length === 1 && segments[0] === 'creators') return { screen: 'creators' };
  if (segments.length === 1 && segments[0] === 'library') return { screen: 'library' };
  if (segments.length === 1 && segments[0] === 'dashboard') return { screen: 'dashboard' };
  if (segments.length === 1 && (segments[0] === 'auth' || segments[0] === 'login')) {
    return { screen: 'auth' };
  }
  if (segments.length === 2 && segments[0] === 'scripts' && segments[1] === 'new') {
    return { screen: 'script-wizard' };
  }
  if (segments.length === 2 && segments[0] === 'profile' && segments[1] === 'edit') {
    return { screen: 'profile-edit' };
  }
  if (segments.length === 2 && segments[0] === 'films' && segments[1] === 'new') {
    return { screen: 'wizard' };
  }
  if (segments.length === 2 && segments[0] === 'films') {
    const film = films.find((item) => item.slug === segments[1] || item.id === segments[1]);
    return film ? { screen: 'watch', filmId: film.id } : { screen: 'not-found' };
  }
  if (segments.length === 2 && segments[0] === 'scripts') {
    const script = scripts.find((item) => item.slug === segments[1] || item.id === segments[1]);
    return script ? { screen: 'script-detail', scriptId: script.id } : { screen: 'not-found' };
  }
  if (segments.length === 2 && segments[0] === 'creators') {
    const creator = creators.find(
      (item) => item.handle.replace(/^@/, '') === segments[1] || item.id === segments[1],
    );
    return creator ? { screen: 'creator-profile', creatorId: creator.id } : { screen: 'not-found' };
  }
  return { screen: 'not-found' };
}

export function pathForScreen(
  screen: ScreenId,
  options: RouteOptions | undefined,
  films: Film[],
  scripts: ScriptItem[],
  creators: Creator[],
) {
  switch (screen) {
    case 'cinema': {
      const tool = options?.toolFilter;
      return tool ? `/?tool=${encodeURIComponent(tool)}` : '/';
    }
    case 'watch': {
      const film = films.find((item) => item.id === options?.filmId);
      return `/films/${encodeURIComponent(film?.slug || options?.filmId || '')}`;
    }
    case 'scripts':
      return '/scripts';
    case 'script-detail': {
      const script = scripts.find((item) => item.id === options?.scriptId);
      return `/scripts/${encodeURIComponent(script?.slug || options?.scriptId || '')}`;
    }
    case 'creators':
      return '/creators';
    case 'creator-profile': {
      const creator = creators.find((item) => item.id === options?.creatorId);
      return `/creators/${encodeURIComponent(creator?.handle.replace(/^@/, '') || options?.creatorId || '')}`;
    }
    case 'dashboard':
      return '/dashboard';
    case 'wizard':
      return '/films/new';
    case 'script-wizard':
      return options?.scriptId ? `/scripts/new?draft=${encodeURIComponent(options.scriptId)}` : '/scripts/new';
    case 'profile-edit':
      return '/profile/edit';
    case 'library':
      return '/library';
    case 'auth':
      return '/auth';
    case 'not-found':
      return '/not-found';
  }
}
