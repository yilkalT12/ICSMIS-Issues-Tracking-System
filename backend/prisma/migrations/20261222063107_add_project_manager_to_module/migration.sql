-- AlterTable
ALTER TABLE "icsmis_modules" ADD COLUMN     "projectManagerId" TEXT;

-- AddForeignKey
ALTER TABLE "icsmis_modules" ADD CONSTRAINT "icsmis_modules_projectManagerId_fkey" FOREIGN KEY ("projectManagerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
