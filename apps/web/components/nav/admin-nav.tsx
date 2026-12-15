'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { ADMIN_NAV, isActive } from './nav-items';

/** Columna lateral en escritorio; fila con desplazamiento horizontal en tablet. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Administración" className="overflow-x-auto lg:overflow-visible">
      <ul className="flex gap-1 px-4 pb-3 lg:flex-col lg:pb-0">
        {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-touch items-center gap-3 rounded-control px-4 font-bold text-neutral hover:bg-coral-wash',
                  active && 'bg-coral-soft font-extrabold text-coral-dark hover:bg-coral-soft',
                )}
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
