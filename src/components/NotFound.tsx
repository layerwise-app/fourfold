import { Link } from '@tanstack/react-router';
import { Shell } from './Shell';

export function NotFound() {
  return (
    <Shell>
      <main className='page plain-page'>
        <h1 className='date'>Nothing on this table</h1>
        <p>This page doesn't exist. Dates in an address look like /day/2027-01-15.</p>
        <div className='buttons'>
          <Link to='/' className='button'>
            Today's cloth
          </Link>
          <Link to='/clothesline' className='button'>
            The clothesline
          </Link>
        </div>
      </main>
    </Shell>
  );
}
