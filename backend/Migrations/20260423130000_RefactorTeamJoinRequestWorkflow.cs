using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class RefactorTeamJoinRequestWorkflow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                SET @idx_exists := (
                    SELECT COUNT(1)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'tm_join_requests'
                      AND INDEX_NAME = 'IX_tm_join_requests_TeamId_Phone_Status'
                );
            ");
            migrationBuilder.Sql("SET @idx_sql := IF(@idx_exists = 1, 'DROP INDEX `IX_tm_join_requests_TeamId_Phone_Status` ON `tm_join_requests`;', 'SELECT 1;');");
            migrationBuilder.Sql("PREPARE idx_stmt FROM @idx_sql;");
            migrationBuilder.Sql("EXECUTE idx_stmt;");
            migrationBuilder.Sql("DEALLOCATE PREPARE idx_stmt;");

            migrationBuilder.AddColumn<string>(
                name: "AdditionalInfo",
                table: "tm_join_requests",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime?>(
                name: "ReviewedAt",
                table: "tm_join_requests",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<int?>(
                name: "ReviewedByUserId",
                table: "tm_join_requests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "StudentId",
                table: "tm_join_requests",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "StudentName",
                table: "tm_join_requests",
                type: "varchar(120)",
                maxLength: 120,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "StudentNumber",
                table: "tm_join_requests",
                type: "varchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.Sql(@"
                UPDATE tm_join_requests jr
                LEFT JOIN users u ON u.PhoneNumber = jr.Phone
                SET
                    jr.StudentName = COALESCE(NULLIF(jr.Name, ''), 'Unknown Student'),
                    jr.StudentNumber = COALESCE(NULLIF(u.StudentId, ''), 'LEGACY'),
                    jr.StudentId = COALESCE(u.Id, 0),
                    jr.AdditionalInfo = jr.Message
            ");

            migrationBuilder.DropColumn(
                name: "Message",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "Name",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "Phone",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "SportType",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "tm_join_requests");

            migrationBuilder.CreateIndex(
                name: "IX_tm_join_requests_StudentId_CreatedAt",
                table: "tm_join_requests",
                columns: new[] { "StudentId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_tm_join_requests_TeamId_StudentId_Status",
                table: "tm_join_requests",
                columns: new[] { "TeamId", "StudentId", "Status" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tm_join_requests_StudentId_CreatedAt",
                table: "tm_join_requests");

            migrationBuilder.DropIndex(
                name: "IX_tm_join_requests_TeamId_StudentId_Status",
                table: "tm_join_requests");

            migrationBuilder.AddColumn<string>(
                name: "Message",
                table: "tm_join_requests",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "Name",
                table: "tm_join_requests",
                type: "varchar(120)",
                maxLength: 120,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "Phone",
                table: "tm_join_requests",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "SportType",
                table: "tm_join_requests",
                type: "varchar(80)",
                maxLength: 80,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int?>(
                name: "UserId",
                table: "tm_join_requests",
                type: "int",
                nullable: true);

            migrationBuilder.Sql(@"
                UPDATE tm_join_requests jr
                LEFT JOIN users u ON u.Id = jr.StudentId
                SET
                    jr.Name = COALESCE(NULLIF(jr.StudentName, ''), 'Unknown Applicant'),
                    jr.Phone = COALESCE(NULLIF(u.PhoneNumber, ''), '0000000000'),
                    jr.SportType = COALESCE((SELECT t.SportType FROM tm_teams t WHERE t.Id = jr.TeamId LIMIT 1), 'Unknown'),
                    jr.Message = jr.AdditionalInfo,
                    jr.UserId = jr.StudentId
            ");

            migrationBuilder.DropColumn(
                name: "AdditionalInfo",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "ReviewedAt",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "ReviewedByUserId",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "StudentId",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "StudentName",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "StudentNumber",
                table: "tm_join_requests");

            migrationBuilder.CreateIndex(
                name: "IX_tm_join_requests_TeamId_Phone_Status",
                table: "tm_join_requests",
                columns: new[] { "TeamId", "Phone", "Status" });
        }
    }
}
