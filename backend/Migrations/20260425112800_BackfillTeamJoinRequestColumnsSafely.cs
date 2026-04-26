using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    /// <inheritdoc />
    public partial class BackfillTeamJoinRequestColumnsSafely : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND COLUMN_NAME = 'StudentId'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `tm_join_requests` ADD COLUMN `StudentId` int NOT NULL DEFAULT 0;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND COLUMN_NAME = 'StudentName'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `tm_join_requests` ADD COLUMN `StudentName` varchar(120) CHARACTER SET utf8mb4 NOT NULL DEFAULT '''';', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND COLUMN_NAME = 'StudentNumber'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `tm_join_requests` ADD COLUMN `StudentNumber` varchar(50) CHARACTER SET utf8mb4 NOT NULL DEFAULT '''';', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND COLUMN_NAME = 'AdditionalInfo'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `tm_join_requests` ADD COLUMN `AdditionalInfo` varchar(1000) CHARACTER SET utf8mb4 NULL;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND COLUMN_NAME = 'ReviewedAt'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `tm_join_requests` ADD COLUMN `ReviewedAt` datetime(6) NULL;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND COLUMN_NAME = 'ReviewedByUserId'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `tm_join_requests` ADD COLUMN `ReviewedByUserId` int NULL;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND INDEX_NAME = 'IX_tm_join_requests_StudentId_CreatedAt'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 0, 'CREATE INDEX `IX_tm_join_requests_StudentId_CreatedAt` ON `tm_join_requests` (`StudentId`, `CreatedAt`);', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");

            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND INDEX_NAME = 'IX_tm_join_requests_TeamId_StudentId_Status'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 0, 'CREATE INDEX `IX_tm_join_requests_TeamId_StudentId_Status` ON `tm_join_requests` (`TeamId`, `StudentId`, `Status`);', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND INDEX_NAME = 'IX_tm_join_requests_StudentId_CreatedAt'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 1, 'DROP INDEX `IX_tm_join_requests_StudentId_CreatedAt` ON `tm_join_requests`;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");

            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND INDEX_NAME = 'IX_tm_join_requests_TeamId_StudentId_Status'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 1, 'DROP INDEX `IX_tm_join_requests_TeamId_StudentId_Status` ON `tm_join_requests`;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");
        }
    }
}
