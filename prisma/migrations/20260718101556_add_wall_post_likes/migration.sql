-- CreateTable
CREATE TABLE "Like" (
    "id" SERIAL NOT NULL,
    "wallPostId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Like_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Like_wallPostId_createdAt_idx" ON "Like"("wallPostId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Like_wallPostId_userId_key" ON "Like"("wallPostId", "userId");

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_wallPostId_fkey" FOREIGN KEY ("wallPostId") REFERENCES "WallPost"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
