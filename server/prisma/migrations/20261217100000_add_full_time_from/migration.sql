-- AlterTable
ALTER TABLE "Staff" ADD COLUMN     "fullTimeFrom" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "prevHourlyWage" INTEGER NOT NULL DEFAULT 0;
