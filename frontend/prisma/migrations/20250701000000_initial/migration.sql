CREATE TABLE "User" (
    "id" TEXT PRIMARY KEY,
    "email" TEXT,
    "password" TEXT
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Predictors" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT,
    "values" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
