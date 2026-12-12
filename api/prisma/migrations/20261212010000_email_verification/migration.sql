ALTER TABLE `User`
    ADD COLUMN `pendingEmail` VARCHAR(191) NULL,
    ADD COLUMN `verificationId` VARCHAR(191) NULL,
    ADD UNIQUE INDEX `User_verificationId_key` (`verificationId`);
