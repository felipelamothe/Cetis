-- CreateEnum
CREATE TYPE "AppointmentKind" AS ENUM ('SESSION', 'INTERVIEW');

-- CreateEnum
CREATE TYPE "CancellationKind" AS ENUM ('PATIENT', 'CENTER', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ChargeReason" AS ENUM ('LATE_CANCELLATION', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "WorkshopKind" AS ENUM ('WORKSHOP', 'COURSE');

-- AlterEnum (a mano: Prisma recrea el tipo, y acá alcanza con renombrar el valor)
ALTER TYPE "AppointmentSource" RENAME VALUE 'RECEPTION' TO 'ADMIN';

-- AlterEnum: el centro no tiene recepción. Si hubiera un usuario con ese rol, la migración falla
-- a propósito: alguien tiene que decidir qué rol le toca.
CREATE TYPE "Role_new" AS ENUM ('ADMIN', 'PROFESSIONAL', 'PATIENT');
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "cancellationKind" "CancellationKind",
ADD COLUMN     "chargeReason" "ChargeReason",
ADD COLUMN     "confirmedAt" TIMESTAMPTZ(3),
ADD COLUMN     "confirmedById" TEXT,
ADD COLUMN     "kind" "AppointmentKind" NOT NULL DEFAULT 'SESSION';

-- AlterTable
ALTER TABLE "AvailabilityRule" ADD COLUMN     "onlineBooking" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Patient" ADD COLUMN     "documentNumber" TEXT,
ADD COLUMN     "healthInsurance" TEXT,
ADD COLUMN     "referralReason" TEXT;

-- AlterTable
ALTER TABLE "Professional" ADD COLUMN     "acceptsInsurance" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "contactPhone" TEXT,
ADD COLUMN     "insuranceInfo" TEXT,
ADD COLUMN     "maxAge" INTEGER,
ADD COLUMN     "minAge" INTEGER,
ADD COLUMN     "slotStepMinutes" INTEGER,
ADD COLUMN     "worksHolidays" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "sessionMinutes" SET DEFAULT 45,
ALTER COLUMN "canEditAvailability" SET DEFAULT true;

-- AlterTable
ALTER TABLE "Specialty" ADD COLUMN     "interviewMinutes" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "maxSessionMinutes" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "minSessionMinutes" INTEGER NOT NULL DEFAULT 45;

-- CreateTable
CREATE TABLE "Workshop" (
    "id" TEXT NOT NULL,
    "kind" "WorkshopKind" NOT NULL DEFAULT 'WORKSHOP',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "audience" TEXT,
    "scheduleText" TEXT,
    "modality" "Modality" NOT NULL DEFAULT 'IN_PERSON',
    "startDate" DATE,
    "endDate" DATE,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Workshop_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Workshop_isPublished_endDate_idx" ON "Workshop"("isPublished", "endDate");

-- CreateIndex
CREATE INDEX "Patient_documentNumber_idx" ON "Patient"("documentNumber");
