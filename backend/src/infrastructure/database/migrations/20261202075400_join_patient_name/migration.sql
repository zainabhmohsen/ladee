-- AlterTable
ALTER TABLE "callback_requests" ADD COLUMN     "patient_name" VARCHAR(120) NOT NULL DEFAULT '',
ALTER COLUMN "contact_name" SET DEFAULT '';
