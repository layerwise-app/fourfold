import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import { Shell } from './Shell';

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <Shell>
      <main className='page plain-page'>
        <h1 className='date'>A thread came loose</h1>
        <p>Something went wrong on this page. Your saved days are safe in this browser.</p>
        <div className='buttons'>
          <button type='button' className='button' onClick={() => void router.invalidate()}>
            Try again
          </button>
          <a href='/' className='button'>
            Today's cloth
          </a>
        </div>
      </main>
    </Shell>
  );
}
