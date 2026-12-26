import type { ReactNode } from 'react';

/** The empty table before the browser knows the day; keeps every size. */
export function TableWaiting({ children }: { children: ReactNode }) {
  return (
    <main className='daily'>
      <div className='board'>
        <div className='board-words'>{children}</div>
        <div className='cloth-spot' />
        <div className='board-picture' />
      </div>
      <noscript>
        <p className='midnight'>Fourfold needs JavaScript to fold cloth.</p>
      </noscript>
    </main>
  );
}
