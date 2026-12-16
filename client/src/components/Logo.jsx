import { Link } from 'react-router-dom';

export default function Logo({ to = '/', size = 'md', darkText = true }) {
  return (
    <Link
      to={to}
      aria-label="SkillSwap home"
      className={'brand ' + size}
      style={{ color: darkText ? 'var(--ink)' : 'white' }}
    >
      <svg width="39" height="39" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M2 18a14 14 0 0 1 14-14h7V.8L39 11 23 21v-5h-9c-5 0-9 2-12 5Z" fill="#5950ee" />
        <path d="M38 22a14 14 0 0 1-14 14h-7v3L1 29l16-10v5h9c5 0 9-2 12-5Z" fill="#818aff" />
      </svg>
      <span>
        Skill<span style={{ color: 'var(--accent)' }}>Swap</span>
      </span>
    </Link>
  );
}
