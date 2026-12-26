import { createFileRoute } from '@tanstack/react-router';
import { Practice } from '~/components/Practice';
import { Shell } from '~/components/Shell';
import { config } from '~/config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/practice')({
  head: () =>
    seo({
      title: `Practice | ${config.name}`,
      description: `Endless printed cloths from ${config.practice.from} to ${config.practice.to} folds. Practice never touches your streak.`,
      path: '/practice'
    }),
  component: () => (
    <Shell>
      <Practice />
    </Shell>
  )
});
