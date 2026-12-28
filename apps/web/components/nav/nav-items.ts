import {
  Ban,
  CalendarDays,
  ChartColumn,
  DoorOpen,
  History,
  House,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  SquareCheck,
  Presentation,
  Tags,
  User,
  UserCog,
  Users,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const PATIENT_NAV: NavItem[] = [
  { href: '/', label: 'Inicio', icon: House },
  { href: '/mis-turnos', label: 'Mis turnos', icon: CalendarDays },
  { href: '/equipo', label: 'Equipo', icon: Users },
  { href: '/talleres', label: 'Talleres', icon: Presentation },
  { href: '/perfil', label: 'Perfil', icon: User },
];

export const PRO_NAV: NavItem[] = [
  { href: '/pro', label: 'Agenda', icon: CalendarDays },
  { href: '/pro/pacientes', label: 'Pacientes', icon: Users },
  { href: '/pro/bloquear', label: 'Bloquear', icon: Ban },
];

export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/agenda', label: 'Agendas', icon: CalendarDays },
  { href: '/admin/turnos', label: 'Turnos', icon: SquareCheck },
  { href: '/admin/pacientes', label: 'Pacientes', icon: User },
  { href: '/admin/profesionales', label: 'Profesionales', icon: Users },
  { href: '/admin/especialidades', label: 'Especialidades', icon: Tags },
  { href: '/admin/salas', label: 'Salas', icon: DoorOpen },
  { href: '/admin/talleres', label: 'Talleres', icon: Presentation },
  { href: '/admin/estadisticas', label: 'Estadísticas', icon: ChartColumn },
  { href: '/admin/usuarios', label: 'Usuarios y permisos', icon: UserCog },
  { href: '/admin/configuracion', label: 'Configuración', icon: Settings },
  { href: '/admin/auditoria', label: 'Auditoría', icon: History },
];

/** La raíz de cada área solo está activa en su ruta exacta. */
export function isActive(pathname: string, href: string): boolean {
  if (href === '/' || href === '/pro' || href === '/admin') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
