/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router';
import { type CSSProperties, type ReactNode, useEffect } from 'react';
import { DefaultCatchBoundary } from '~/components/DefaultCatchBoundary';
import { NotFound } from '~/components/NotFound';
import { config } from '~/config';
import { registerOffline } from '~/lib/offline';
import { site } from '~/lib/site';
import { sendWaiting } from '~/state/everyone';
import { useSave } from '~/state/store';
import { seo } from '~/utils/seo';
import '~/styles/app.css';

export const Route = createRootRoute({
  // Site-wide defaults; each page's `seo()` overrides tags with the same name.
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: config.colors.light },
      ...(site.googleSiteVerification
        ? [{ name: 'google-site-verification', content: site.googleSiteVerification }]
        : []),
      ...seo({ title: site.name, description: site.description }).meta
    ],
    links: [
      { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
      { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' }
    ]
  }),
  errorComponent: (props) => (
    <RootDocument>
      <DefaultCatchBoundary {...props} />
    </RootDocument>
  ),
  notFoundComponent: () => <NotFound />,
  component: () => (
    <RootDocument>
      <Outlet />
    </RootDocument>
  )
});

/** Colors and fonts come from `src/config.ts`; the CSS only uses their names. */
const tokens = Object.fromEntries([
  ...Object.entries(config.colors).map(([name, value]) => [`--color-${name}`, value]),
  ...Object.entries(config.fonts).map(([name, value]) => [`--font-${name}`, value])
]) as CSSProperties;

function RootDocument({ children }: { children: ReactNode }) {
  const contrast = useSave()?.contrast ?? false;
  useEffect(() => {
    registerOffline();
    const send = () => void sendWaiting();
    const timer = setTimeout(send, 4000);
    window.addEventListener('online', send);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', send);
    };
  }, []);
  return (
    <html lang='en' style={tokens} data-contrast={contrast ? 'high' : undefined}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
