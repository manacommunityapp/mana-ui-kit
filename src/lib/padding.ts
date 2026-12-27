const ALL_SIDES = /(?:^|\s)p-\S/;
const TOP = /(?:^|\s)(?:p|py|pt)-\S/;
const BOTTOM = /(?:^|\s)(?:p|py|pb)-\S/;

/**
 * Default padding for a card section, without the parts the caller sets.
 *
 * Tailwind orders its utilities itself, so a default `p-5 pt-0` beats a caller's `p-4` or `p-0` no
 * matter which class comes last. Defaults that would clash have to be left out instead.
 * Responsive classes such as `sm:p-6` already win over the defaults and leave them in place.
 */
export function sectionPadding(
  className: string | undefined,
  defaults: { all: string; top?: string; bottom?: string },
): string {
  const own = className ?? "";
  return [
    ALL_SIDES.test(own) ? "" : defaults.all,
    defaults.top && !TOP.test(own) ? defaults.top : "",
    defaults.bottom && !BOTTOM.test(own) ? defaults.bottom : "",
  ]
    .filter(Boolean)
    .join(" ");
}
