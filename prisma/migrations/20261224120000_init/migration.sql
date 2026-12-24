CREATE TYPE "Language" AS ENUM ('JAVASCRIPT', 'PYTHON');
CREATE TYPE "Verdict" AS ENUM ('ACCEPTED', 'WRONG_ANSWER', 'RUNTIME_ERROR', 'TIME_LIMIT');

CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "clerkId" TEXT,
    "guestKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Submission" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "code" TEXT NOT NULL,
    "verdict" "Verdict" NOT NULL,
    "passed" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "runtimeMs" INTEGER NOT NULL,
    "firstFail" JSONB,
    "ipHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Review" (
    "playerId" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "slipped" BOOLEAN NOT NULL DEFAULT false,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "solvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Review_pkey" PRIMARY KEY ("playerId","problem")
);

CREATE TABLE "JudgeUsage" (
    "day" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "JudgeUsage_pkey" PRIMARY KEY ("day")
);

CREATE UNIQUE INDEX "Player_clerkId_key" ON "Player"("clerkId");
CREATE UNIQUE INDEX "Player_guestKey_key" ON "Player"("guestKey");
CREATE INDEX "Submission_playerId_createdAt_idx" ON "Submission"("playerId", "createdAt");
CREATE INDEX "Submission_playerId_problem_createdAt_idx" ON "Submission"("playerId", "problem", "createdAt");
CREATE INDEX "Submission_ipHash_createdAt_idx" ON "Submission"("ipHash", "createdAt");
CREATE INDEX "Review_playerId_dueAt_idx" ON "Review"("playerId", "dueAt");

ALTER TABLE "Submission" ADD CONSTRAINT "Submission_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
