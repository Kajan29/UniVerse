using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class AddAiPosterPublishColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'AiPosterDesigns'
                      AND COLUMN_NAME = 'IsPublished'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `AiPosterDesigns` ADD `IsPublished` tinyint(1) NOT NULL DEFAULT FALSE;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @col_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'AiPosterDesigns'
                      AND COLUMN_NAME = 'SlotIndex'
                );
            ");
            migrationBuilder.Sql("SET @col_sql := IF(@col_exists = 0, 'ALTER TABLE `AiPosterDesigns` ADD `SlotIndex` int NULL;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE col_stmt FROM @col_sql;");
            migrationBuilder.Sql("EXECUTE col_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE col_stmt;");

            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'AiPosterDesigns'
                      AND INDEX_NAME = 'IX_AiPosterDesigns_IsPublished'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 0, 'CREATE INDEX `IX_AiPosterDesigns_IsPublished` ON `AiPosterDesigns` (`IsPublished`);', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");

            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'AiPosterDesigns'
                      AND INDEX_NAME = 'IX_AiPosterDesigns_SlotIndex'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 0, 'CREATE INDEX `IX_AiPosterDesigns_SlotIndex` ON `AiPosterDesigns` (`SlotIndex`);', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Intentionally no-op: this migration is used only to align AiPoster publish schema safely
            // across environments where associated tables may have been provisioned outside EF.
        }
    }
}
