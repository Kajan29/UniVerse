ALTER TABLE tm_join_requests
  ADD COLUMN AdditionalInfo varchar(1000) NULL,
  ADD COLUMN ReviewedAt datetime(6) NULL,
  ADD COLUMN ReviewedByUserId int NULL,
  ADD COLUMN StudentId int NOT NULL DEFAULT 0,
  ADD COLUMN StudentName varchar(120) NOT NULL DEFAULT '',
  ADD COLUMN StudentNumber varchar(50) NOT NULL DEFAULT '';

UPDATE tm_join_requests jr
LEFT JOIN users u ON u.PhoneNumber = jr.Phone
SET
  jr.StudentName = COALESCE(NULLIF(jr.Name, ''), 'Unknown Student'),
  jr.StudentNumber = COALESCE(NULLIF(u.StudentId, ''), 'LEGACY'),
  jr.StudentId = COALESCE(u.Id, 0),
  jr.AdditionalInfo = jr.Message;

ALTER TABLE tm_join_requests
  DROP COLUMN Message,
  DROP COLUMN Name,
  DROP COLUMN Phone,
  DROP COLUMN SportType,
  DROP COLUMN UserId;

CREATE INDEX IX_tm_join_requests_StudentId_CreatedAt ON tm_join_requests (StudentId, CreatedAt);
CREATE INDEX IX_tm_join_requests_TeamId_StudentId_Status ON tm_join_requests (TeamId, StudentId, Status);

INSERT IGNORE INTO `__EFMigrationsHistory` (MigrationId, ProductVersion) VALUES ('20260423130000_RefactorTeamJoinRequestWorkflow', '8.0.0');
