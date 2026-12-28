import * as shared from '@cetis/shared';
import { describe, expect, it } from 'vitest';
import * as prisma from '../../src/generated/prisma/enums.js';

describe('enums de Prisma y de @cetis/shared', () => {
  it.each([
    ['Role', prisma.Role, shared.ROLES],
    ['Modality', prisma.Modality, shared.MODALITIES],
    ['AppointmentStatus', prisma.AppointmentStatus, shared.APPOINTMENT_STATUSES],
    ['AppointmentSource', prisma.AppointmentSource, shared.APPOINTMENT_SOURCES],
    ['AppointmentKind', prisma.AppointmentKind, shared.APPOINTMENT_KINDS],
    ['CancellationKind', prisma.CancellationKind, shared.CANCELLATION_KINDS],
    ['ChargeReason', prisma.ChargeReason, shared.CHARGE_REASONS],
    ['WorkshopKind', prisma.WorkshopKind, shared.WORKSHOP_KINDS],
    ['ExceptionType', prisma.ExceptionType, shared.EXCEPTION_TYPES],
    ['GuardianRelationship', prisma.GuardianRelationship, shared.GUARDIAN_RELATIONSHIPS],
    ['NotificationChannel', prisma.NotificationChannel, shared.NOTIFICATION_CHANNELS],
    ['NotificationStatus', prisma.NotificationStatus, shared.NOTIFICATION_STATUSES],
    ['UserTokenType', prisma.UserTokenType, shared.USER_TOKEN_TYPES],
  ])('%s coincide', (_name, prismaEnum, sharedValues) => {
    expect(Object.values(prismaEnum).sort()).toEqual([...sharedValues].sort());
  });
});
