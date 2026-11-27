/**
 * The seam for search. The shell's search button, "/" and Cmd/Ctrl+K call openSearch(); Escape calls
 * closeSearch(). Until src/ui/SearchPalette.tsx exists nothing listens, so opening does nothing visible.
 * The palette should render when `searchOpen.value` is true and call closeSearch() when it is done.
 */
import { signal } from '@preact/signals';

export const searchOpen = signal(false);

export function openSearch(): void {
  searchOpen.value = true;
}

export function closeSearch(): void {
  searchOpen.value = false;
}
