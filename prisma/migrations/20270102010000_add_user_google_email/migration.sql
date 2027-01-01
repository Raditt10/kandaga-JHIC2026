-- AlterTable
ALTER TABLE "users" ADD COLUMN     "google_email" CITEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_google_email_key" ON "users"("google_email");
