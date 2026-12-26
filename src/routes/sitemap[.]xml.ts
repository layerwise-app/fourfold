import { createFileRoute } from '@tanstack/react-router';
import { config } from '~/config';
import { addDays, dayFromNumber } from '~/game/calendar';
import { sitemapPaths, siteUrl } from '~/lib/site';

// Lists `sitemapPaths` and every day that has begun everywhere on Earth.
export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const last = dayFromNumber(Math.floor((Date.now() - 12 * 3_600_000) / 86_400_000));
        const days: string[] = [];
        for (let day = config.firstDay; day <= last; day = addDays(day, 1))
          days.push(`/day/${day}`);
        const urls = [...sitemapPaths, ...days]
          .map((path) => `  <url><loc>${escapeXml(siteUrl(path))}</loc></url>`)
          .join('\n');
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
          { headers: { 'content-type': 'application/xml; charset=utf-8' } }
        );
      }
    }
  }
});

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
