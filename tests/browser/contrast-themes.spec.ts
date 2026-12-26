// Windows contrast themes. A theme replaces the colour of words, but our icons are drawings filled with a colour, which
// it leaves alone. So base.css gives icons the theme's colour for the words beside them (--ggds-icon-paint), and this
// opens every example in a dark and a light theme and measures each icon against what is behind it.
import { expect, test } from '@playwright/test';
import { EXAMPLES } from './pages.ts';

/** Every icon on the page with less than 3:1 contrast (WCAG 1.4.11), hidden ones included, and how many there are. */
const faintIcons = () => {
  const rgb = (colour: string) => (colour.match(/[\d.]+/g) ?? []).map(Number);
  const light = ([r = 0, g = 0, b = 0]: number[]) => [r, g, b]
    .map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  const behind = (el: Element | null): number[] => {
    if (!el) return rgb(getComputedStyle(document.documentElement).backgroundColor);
    const colour = rgb(getComputedStyle(el).backgroundColor);
    return colour[3] === 0 ? behind(el.parentElement) : colour;
  };
  const faint: string[] = [];
  let icons = 0;
  for (const el of document.querySelectorAll('body *')) {
    for (const part of [null, '::before', '::after']) {
      const style = getComputedStyle(el, part);
      if (style.maskImage === 'none' || style.content === 'none' || !style.maskImage.includes('url(')) continue;
      icons += 1;
      const [a, b] = [light(rgb(style.backgroundColor)), light(behind(part ? el : el.parentElement))].sort((x, y) => y - x) as [number, number];
      const contrast = (a + 0.05) / (b + 0.05);
      if (contrast < 3) faint.push(`${el.className}${part ?? ''} ${contrast.toFixed(1)}`);
    }
  }
  return { icons, faint: [...new Set(faint)] };
};

for (const colorScheme of ['dark', 'light'] as const) {
  test(`every icon shows in a ${colorScheme} contrast theme`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'contrast themes: desktop only');
    test.slow();
    await page.emulateMedia({ forcedColors: 'active', colorScheme, reducedMotion: 'reduce' });
    const faint: string[] = [];
    let icons = 0;
    for (const example of EXAMPLES) {
      await page.goto(example);
      const found = await page.evaluate(faintIcons);
      icons += found.icons;
      faint.push(...found.faint.map((icon) => `${example}: ${icon}`));
    }
    expect(icons).toBeGreaterThan(50);
    expect(faint).toEqual([]);
  });
}
