-- Remove Elf Teams (groups)
ALTER TABLE "Invitation" DROP COLUMN "groupId";
ALTER TABLE "SecretSantaEvent" DROP COLUMN "groupId";
ALTER TABLE "Memory" DROP COLUMN "groupId";
DROP TABLE "GroupMember";
DROP TABLE "Group";
