using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class AddSportTypeBasedMonthlyPoints : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
SET @has_old := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'MaxPlayers'
);
SET @has_new := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'Capacity'
);
SET @sql := IF(@has_old > 0 AND @has_new = 0,
    'ALTER TABLE `facilities` RENAME COLUMN `MaxPlayers` TO `Capacity`',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_old := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'MaxBookingHours'
);
SET @has_new := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'MaxBookingDuration'
);
SET @sql := IF(@has_old > 0 AND @has_new = 0,
    'ALTER TABLE `facilities` RENAME COLUMN `MaxBookingHours` TO `MaxBookingDuration`',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_old := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'AdvanceDaysLimit'
);
SET @has_new := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'AdvanceBookingDaysLimit'
);
SET @sql := IF(@has_old > 0 AND @has_new = 0,
    'ALTER TABLE `facilities` RENAME COLUMN `AdvanceDaysLimit` TO `AdvanceBookingDaysLimit`',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'Amenities'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `Amenities` longtext NULL',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'CancellationDeadlineHours'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `CancellationDeadlineHours` int NOT NULL DEFAULT 24',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'ContactInfo'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `ContactInfo` longtext NULL',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'MinBookingDuration'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `MinBookingDuration` int NOT NULL DEFAULT 1',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'MaxConsecutiveBookingsPerDay'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `MaxConsecutiveBookingsPerDay` int NOT NULL DEFAULT 1',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'RequiresApproval'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `RequiresApproval` tinyint(1) NOT NULL DEFAULT 0',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'OpeningTime'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `OpeningTime` time(6) NOT NULL DEFAULT ''08:00:00''',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'facilities' AND COLUMN_NAME = 'ClosingTime'
);
SET @sql := IF(@exists = 0,
    'ALTER TABLE `facilities` ADD COLUMN `ClosingTime` time(6) NOT NULL DEFAULT ''22:00:00''',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE `facilities`
SET `UpdatedAt` = UTC_TIMESTAMP()
WHERE `UpdatedAt` IS NULL;
");

            migrationBuilder.CreateTable(
                name: "studentsportpoints",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    StudentId = table.Column<int>(type: "int", nullable: false),
                    SportType = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    MonthlyPoints = table.Column<int>(type: "int", nullable: false, defaultValue: 10),
                    UsedPoints = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    Year = table.Column<int>(type: "int", nullable: false),
                    Month = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_studentsportpoints", x => x.Id);
                    table.ForeignKey(
                        name: "FK_studentsportpoints_users_StudentId",
                        column: x => x.StudentId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_studentsportpoints_StudentId_SportType_Year_Month",
                table: "studentsportpoints",
                columns: new[] { "StudentId", "SportType", "Year", "Month" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "studentsportpoints");

            migrationBuilder.DropColumn(
                name: "Amenities",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "CancellationDeadlineHours",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "ClosingTime",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "ContactInfo",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "OpeningTime",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "MinBookingDuration",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "MaxConsecutiveBookingsPerDay",
                table: "facilities");

            migrationBuilder.DropColumn(
                name: "RequiresApproval",
                table: "facilities");

            migrationBuilder.RenameColumn(
                name: "Capacity",
                table: "facilities",
                newName: "MaxPlayers");

            migrationBuilder.RenameColumn(
                name: "MaxBookingDuration",
                table: "facilities",
                newName: "MaxBookingHours");

            migrationBuilder.RenameColumn(
                name: "AdvanceBookingDaysLimit",
                table: "facilities",
                newName: "AdvanceDaysLimit");

            migrationBuilder.AlterColumn<DateTime>(
                name: "UpdatedAt",
                table: "facilities",
                type: "datetime(6)",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "datetime(6)",
                oldDefaultValueSql: "UTC_TIMESTAMP()");

            migrationBuilder.UpdateData(
                table: "facilities",
                keyColumn: "Rules",
                keyValue: null,
                column: "Rules",
                value: "");

            migrationBuilder.AlterColumn<string>(
                name: "Rules",
                table: "facilities",
                type: "varchar(2000)",
                maxLength: 2000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(2000)",
                oldMaxLength: 2000,
                oldNullable: true)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.UpdateData(
                table: "facilities",
                keyColumn: "Description",
                keyValue: null,
                column: "Description",
                value: "");

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "facilities",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(1000)",
                oldMaxLength: 1000,
                oldNullable: true)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");
        }
    }
}
