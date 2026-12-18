/** Normalises a pathname so "/about", "/about/" and "/about.html" compare equal. */
export function normalizePath(path: string): string {
  const clean = path.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

/** True when `url` points at the page being rendered (the template marks it with `w--current`). */
export function isCurrent(url: string, pathname: string): boolean {
  if (/^[a-z]+:/i.test(url) || url.startsWith('#')) return false;
  return normalizePath(url.split('#')[0]) === normalizePath(pathname);
}

/** Attributes for a link that may point at the current page. */
export function linkAttrs(url: string, pathname: string, className: string) {
  const current = isCurrent(url, pathname);
  return {
    href: url,
    class: current ? `${className} w--current` : className,
    'aria-current': current ? ('page' as const) : undefined,
  };
}

/**
 * Value of a `data-ix-target` attribute: tells the interactions runtime which element of
 * which component this is (`component`/`element`), and which instance it belongs to (`instance`),
 * so a hover on one button only animates that button.
 */
export function ixTarget(component: string, element: string, instance: string[]): string {
  return JSON.stringify([[[component, element], instance]]);
}

const monthDayYear = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** "October 2, 2026", the date format the template uses. */
export function formatDate(date: Date): string {
  return monthDayYear.format(date);
}
