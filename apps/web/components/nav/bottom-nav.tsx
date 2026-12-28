'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { PATIENT_NAV, PRO_NAV, isActive } from './nav-items';

const ITEMS = { patient: PATIENT_NAV, pro: PRO_NAV };

/** Barra inferior fija de la web de pacientes y de /pro. */
export function BottomNav({ area }: { area: keyof typeof ITEMS }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-xl">
        {ITEMS[area].map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-auto">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 font-bold whitespace-nowrap text-muted',
                  area === 'pro' ? 'text-base' : 'text-sm',
                  active && 'font-extrabold text-coral-strong',
                )}
              >
                <Icon aria-hidden className="size-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
