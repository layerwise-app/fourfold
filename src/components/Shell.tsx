import { Link } from '@tanstack/react-router';
import { type ReactNode, useRef } from 'react';
import { config } from '~/config';
import { play, wake } from '~/state/sound';
import { update, useSave } from '~/state/store';

const pages = [
  { to: '/clothesline', label: 'Clothesline' },
  ...(config.parts.practice ? ([{ to: '/practice', label: 'Practice' }] as const) : []),
  { to: '/how', label: 'How to play' }
] as const;

/** Name, links, and footer. The page itself has no frame. */
export function Shell({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  const settings = useRef<HTMLDialogElement>(null);
  return (
    <div className='shell'>
      <header className='top'>
        <Link to='/' className='name'>
          {config.name}
        </Link>
        <nav aria-label='Main'>
          {pages.map(({ to, label }) => (
            <Link key={to} to={to} className='nav-link'>
              {to === '/how' ? (
                <span>
                  How<span className='wide-only'>&nbsp;to play</span>
                </span>
              ) : (
                label
              )}
            </Link>
          ))}
          <button type='button' className='nav-link' onClick={() => settings.current?.showModal()}>
            Settings
          </button>
        </nav>
      </header>
      {children}
      {footer && <Footer />}
      <Settings dialog={settings} />
    </div>
  );
}

function Footer() {
  return (
    <footer className='foot'>
      <p>1 cloth, 1 picture, every day at midnight.</p>
      <a href='https://layerwise.app' target='_blank' rel='noopener'>
        <img src='https://layerwise.app/powered-by.png' alt='Powered by Layerwise' width={174} height={28} loading='lazy' />
      </a>
    </footer>
  );
}

function Settings({ dialog }: { dialog: React.RefObject<HTMLDialogElement | null> }) {
  const save = useSave();
  const close = () => dialog.current?.close();
  return (
    <dialog
      ref={dialog}
      className='sheet'
      aria-labelledby='settings-title'
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className='sheet-body'>
        <h2 id='settings-title'>Settings</h2>
        {config.parts.sound && (
          <Switch
            label='Sound'
            note='Cloth, a soft snap, and a clothespin'
            on={save?.sound ?? true}
            onChange={(sound) => {
              update((s) => ({ ...s, sound }));
              if (sound) {
                wake();
                setTimeout(() => play('peg'), 80);
              }
            }}
          />
        )}
        <Switch
          label='High contrast'
          note='Stronger colors on every cloth'
          on={save?.contrast ?? false}
          onChange={(contrast) => update((s) => ({ ...s, contrast }))}
        />
        {config.parts.lesson && (
          <Link to='/' search={{ lesson: true }} className='button' onClick={close}>
            Play the lesson again
          </Link>
        )}
        <button type='button' className='button sheet-close' onClick={close}>
          Close
        </button>
        <a className='sheet-made' href='https://layerwise.app' target='_blank' rel='noopener'>
          Powered by Layerwise
        </a>
      </div>
    </dialog>
  );
}

function Switch({ label, note, on, onChange }: { label: string; note: string; on: boolean; onChange(on: boolean): void }) {
  return (
    <button type='button' role='switch' aria-checked={on} className='switch' onClick={() => onChange(!on)}>
      <span>
        <b>{label}</b>
        <small>{note}</small>
      </span>
      <span className='switch-mark' aria-hidden>
        <span className='switch-word'>{on ? 'On' : 'Off'}</span>
        <span className='switch-track' />
      </span>
    </button>
  );
}
