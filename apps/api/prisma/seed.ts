/**
 * Datos iniciales. Se puede correr las veces que haga falta: no duplica ni pisa lo que ya
 * se haya editado desde el panel.
 *
 *   pnpm db:seed
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { DEFAULT_SETTINGS } from '@cetis/shared';
import { hash } from 'argon2';
import { config } from 'dotenv';
import { type Modality, Prisma, PrismaClient } from '../src/generated/prisma/client.js';

config({ path: new URL('../../../.env', import.meta.url), quiet: true });

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: required('DATABASE_URL') }),
});

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable ${name} (ver .env.example)`);
  return value;
}

/** Columnas `date`: Prisma las representa como medianoche UTC. */
const date = (iso: string) => new Date(`${iso}T00:00:00Z`);
const at = (hour: number, minute = 0) => hour * 60 + minute;

/** Duraciones que informó el centro. Las que no figuran usan 45 a 60, con entrevista de 60. */
const SPECIALTIES: Prisma.SpecialtyCreateInput[] = [
  { name: 'Psicología', slug: 'psicologia' },
  {
    name: 'Terapia ocupacional',
    slug: 'terapia-ocupacional',
    minSessionMinutes: 45,
    maxSessionMinutes: 45,
    interviewMinutes: 60,
  },
  {
    name: 'Fonoaudiología',
    slug: 'fonoaudiologia',
    minSessionMinutes: 30,
    maxSessionMinutes: 45,
    interviewMinutes: 45,
  },
  { name: 'Psicopedagogía', slug: 'psicopedagogia' },
  { name: 'Musicoterapia', slug: 'musicoterapia' },
  { name: 'Rehabilitación visual', slug: 'rehabilitacion-visual' },
];

/** Cuatro salas fijas por área y una compartida, también para talleres. */
const ROOMS = [
  'Sala de Terapia ocupacional',
  'Sala de Psicología',
  'Sala de Fonoaudiología',
  'Sala de Psicopedagogía',
  'Multiespacio',
];

/**
 * Feriados nacionales según la Ley 27.399, con los trasladables en su fecha de traslado.
 *
 * Sin definir al 15/12/2026, a cargar desde el panel cuando se publiquen:
 *  - el traslado del 20/11/2027, que cae sábado;
 *  - los días no laborables con fines turísticos de 2027.
 */
const HOLIDAYS: Array<[string, string]> = [
  ['2026-12-25', 'Navidad'],
  ['2027-01-01', 'Año Nuevo'],
  ['2027-02-08', 'Carnaval'],
  ['2027-02-09', 'Carnaval'],
  ['2027-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'],
  ['2027-03-26', 'Viernes Santo'],
  ['2027-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'],
  ['2027-05-01', 'Día del Trabajador'],
  ['2027-05-25', 'Día de la Revolución de Mayo'],
  ['2027-06-20', 'Paso a la Inmortalidad del General Manuel Belgrano'],
  ['2027-06-21', 'Paso a la Inmortalidad del General Martín Miguel de Güemes'],
  ['2027-07-09', 'Día de la Independencia'],
  ['2027-08-16', 'Paso a la Inmortalidad del General José de San Martín'],
  ['2027-10-11', 'Día del Respeto a la Diversidad Cultural'],
  ['2027-11-20', 'Día de la Soberanía Nacional'],
  ['2027-12-08', 'Día de la Inmaculada Concepción de María'],
  ['2027-12-25', 'Navidad'],
];

interface DemoProfessional {
  email: string;
  firstName: string;
  lastName: string;
  specialty: string;
  room: string;
  modalities: Modality[];
  bio: string;
  sessionMinutes?: number;
  slotStepMinutes?: number;
  minAge?: number;
  maxAge?: number;
  worksHolidays?: boolean;
  acceptsInsurance?: boolean;
  /** Días ISO (1 = lunes) y franjas en minutos. */
  schedule: Array<{ weekdays: number[]; startMinute: number; endMinute: number }>;
}

/**
 * Profesionales inventadas (las cinco primeras, de los bocetos), sin superposición de salas entre
 * sí. Cubren los casos que pidió el centro: edades, obra social, feriados y sesiones de 30 minutos.
 */
const DEMO_PROFESSIONALS: DemoProfessional[] = [
  {
    email: 'alejandra.gonzalez@cetis.test',
    firstName: 'Alejandra',
    lastName: 'Gonzalez',
    specialty: 'terapia-ocupacional',
    room: 'Sala de Terapia ocupacional',
    modalities: ['IN_PERSON'],
    bio: 'Terapista ocupacional. Atención temprana.',
    maxAge: 3,
    acceptsInsurance: true,
    schedule: [{ weekdays: [1, 2, 3, 4], startMinute: at(7), endMinute: at(14) }],
  },
  {
    email: 'martina.sosa@cetis.test',
    firstName: 'Martina',
    lastName: 'Sosa',
    specialty: 'psicologia',
    room: 'Sala de Psicología',
    modalities: ['IN_PERSON', 'VIRTUAL'],
    bio: 'Psicóloga. Atiende personas adultas.',
    minAge: 18,
    worksHolidays: true,
    schedule: [
      { weekdays: [1, 2, 3, 4], startMinute: at(17), endMinute: at(20) },
      // Descanso al mediodía: dos franjas el mismo día.
      { weekdays: [5], startMinute: at(9), endMinute: at(13) },
      { weekdays: [5], startMinute: at(14), endMinute: at(18) },
    ],
  },
  {
    email: 'diego.paz@cetis.test',
    firstName: 'Diego',
    lastName: 'Paz',
    specialty: 'terapia-ocupacional',
    room: 'Sala de Terapia ocupacional',
    modalities: ['IN_PERSON'],
    bio: 'Terapista ocupacional. Integración sensorial.',
    minAge: 4,
    maxAge: 17,
    schedule: [
      { weekdays: [1, 2, 3, 4], startMinute: at(14), endMinute: at(19) },
      { weekdays: [5], startMinute: at(9), endMinute: at(15) },
    ],
  },
  {
    email: 'ana.rios@cetis.test',
    firstName: 'Ana',
    lastName: 'Ríos',
    specialty: 'fonoaudiologia',
    room: 'Sala de Fonoaudiología',
    modalities: ['IN_PERSON'],
    bio: 'Fonoaudióloga. Lenguaje y comunicación infantil.',
    sessionMinutes: 30,
    slotStepMinutes: 30,
    maxAge: 12,
    acceptsInsurance: true,
    schedule: [{ weekdays: [2, 4], startMinute: at(9), endMinute: at(18) }],
  },
  {
    email: 'laura.vega@cetis.test',
    firstName: 'Laura',
    lastName: 'Vega',
    specialty: 'psicopedagogia',
    room: 'Sala de Psicopedagogía',
    modalities: ['IN_PERSON'],
    bio: 'Psicopedagoga. Acompañamiento escolar.',
    schedule: [{ weekdays: [1, 3, 5], startMinute: at(10), endMinute: at(18) }],
  },
  {
    email: 'bruno.molina@cetis.test',
    firstName: 'Bruno',
    lastName: 'Molina',
    specialty: 'musicoterapia',
    room: 'Multiespacio',
    modalities: ['IN_PERSON'],
    bio: 'Musicoterapia individual para todas las edades.',
    schedule: [{ weekdays: [1, 3], startMinute: at(14), endMinute: at(18) }],
  },
  {
    email: 'carla.nunez@cetis.test',
    firstName: 'Carla',
    lastName: 'Núñez',
    specialty: 'rehabilitacion-visual',
    room: 'Multiespacio',
    modalities: ['IN_PERSON'],
    bio: 'Rehabilitación visual y orientación en la vida diaria.',
    schedule: [{ weekdays: [2, 4], startMinute: at(9), endMinute: at(13) }],
  },
];

/** Cartelera de ejemplo. El id fijo evita duplicarla al volver a correr el seed. */
const DEMO_WORKSHOPS: Prisma.WorkshopCreateManyInput[] = [
  {
    id: 'demo-taller-musica',
    kind: 'WORKSHOP',
    title: 'Música y movimiento',
    description: 'Un espacio grupal para explorar el ritmo, la voz y los instrumentos.',
    audience: 'Niños de 6 a 10 años',
    scheduleText: 'Viernes de 17 a 18:30',
    startDate: date('2027-03-05'),
    isPublished: true,
  },
  {
    id: 'demo-curso-familias',
    kind: 'COURSE',
    title: 'Lenguaje en los primeros años',
    description: 'Cuatro encuentros para familias sobre cómo acompañar el desarrollo del habla.',
    audience: 'Familias y docentes',
    scheduleText: 'Martes de 19 a 20:30',
    modality: 'VIRTUAL',
    startDate: date('2027-04-06'),
    endDate: date('2027-04-27'),
    isPublished: true,
  },
];

async function seedAdmin(): Promise<void> {
  const email = required('SEED_ADMIN_EMAIL').toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return;

  const password = required('SEED_ADMIN_PASSWORD');
  if (process.env.NODE_ENV === 'production' && password === 'cetis-admin-local') {
    throw new Error('SEED_ADMIN_PASSWORD es la de ejemplo: definí otra en producción.');
  }
  await prisma.user.create({
    data: {
      email,
      role: 'ADMIN',
      firstName: 'Administración',
      passwordHash: await hash(password), // argon2id por defecto
      emailVerifiedAt: new Date(),
    },
  });
}

async function seedCatalog(): Promise<void> {
  for (const specialty of SPECIALTIES) {
    await prisma.specialty.upsert({
      where: { slug: specialty.slug },
      create: specialty,
      update: {},
    });
  }
  for (const name of ROOMS) {
    await prisma.room.upsert({ where: { name }, create: { name }, update: {} });
  }
  await prisma.holiday.createMany({
    data: HOLIDAYS.map(([day, name]) => ({ date: date(day), name })),
    skipDuplicates: true,
  });
  await prisma.setting.createMany({
    data: Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({
      key,
      value: value ?? Prisma.JsonNull,
    })),
    skipDuplicates: true,
  });
}

async function seedDemoProfessionals(): Promise<void> {
  for (const demo of DEMO_PROFESSIONALS) {
    const existing = await prisma.user.findUnique({ where: { email: demo.email } });
    if (existing) continue;

    const room = await prisma.room.findUniqueOrThrow({ where: { name: demo.room } });
    await prisma.professional.create({
      data: {
        firstName: demo.firstName,
        lastName: demo.lastName,
        title: 'Lic.',
        bio: demo.bio,
        modalities: demo.modalities,
        sessionMinutes: demo.sessionMinutes,
        slotStepMinutes: demo.slotStepMinutes,
        minAge: demo.minAge,
        maxAge: demo.maxAge,
        worksHolidays: demo.worksHolidays,
        acceptsInsurance: demo.acceptsInsurance,
        infoForPatients: 'Llegar 10 minutos antes de la primera sesión',
        defaultRoom: { connect: { id: room.id } },
        // Sin contraseña: todavía no aceptó la invitación.
        user: { create: { email: demo.email, role: 'PROFESSIONAL' } },
        specialties: { create: { specialty: { connect: { slug: demo.specialty } } } },
        availabilityRules: {
          create: demo.schedule.flatMap(({ weekdays, startMinute, endMinute }) =>
            weekdays.map((weekday) => ({
              weekday,
              startMinute,
              endMinute,
              roomId: room.id,
              validFrom: date('2026-12-01'),
            })),
          ),
        },
      },
    });
  }
}

try {
  await seedAdmin();
  await seedCatalog();
  if (process.env.SEED_DEMO === 'true' && process.env.NODE_ENV !== 'production') {
    await seedDemoProfessionals();
    await prisma.workshop.createMany({ data: DEMO_WORKSHOPS, skipDuplicates: true });
  }
  console.log('Seed listo:', {
    usuarios: await prisma.user.count(),
    especialidades: await prisma.specialty.count(),
    salas: await prisma.room.count(),
    profesionales: await prisma.professional.count(),
    horarios: await prisma.availabilityRule.count(),
    feriados: await prisma.holiday.count(),
    politicas: await prisma.setting.count(),
    talleres: await prisma.workshop.count(),
  });
} finally {
  await prisma.$disconnect();
}
