using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class AddSystemSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "system_settings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    SettingKey = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    SettingValue = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Category = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false, defaultValue: "general")
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Description = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_system_settings", x => x.Id);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_system_settings_SettingKey",
                table: "system_settings",
                column: "SettingKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_system_settings_Category",
                table: "system_settings",
                column: "Category");

            // Seed default settings
            var now = DateTime.UtcNow;
            migrationBuilder.InsertData(
                table: "system_settings",
                columns: new[] { "SettingKey", "SettingValue", "Category", "Description", "CreatedAt", "UpdatedAt" },
                values: new object[,]
                {
                    // General
                    { "siteName", "UniVerse", "general", "Application name", now, now },
                    { "siteDescription", "University Management System", "general", "Application description", now, now },
                    { "contactEmail", "admin@universe.edu", "general", "Contact email address", now, now },
                    { "timezone", "UTC", "general", "System timezone", now, now },
                    { "language", "en", "general", "Default language", now, now },
                    // Notifications
                    { "emailNotifications", "true", "notifications", "Enable email notifications", now, now },
                    { "pushNotifications", "true", "notifications", "Enable push notifications", now, now },
                    { "weeklyReports", "true", "notifications", "Send weekly reports", now, now },
                    { "securityAlerts", "true", "notifications", "Send security alerts", now, now },
                    // Security
                    { "twoFactorAuth", "false", "security", "Require two-factor authentication", now, now },
                    { "sessionTimeout", "30", "security", "Session timeout in minutes", now, now },
                    { "passwordExpiry", "90", "security", "Password expiry in days", now, now },
                    // Appearance
                    { "theme", "dark", "appearance", "Default theme", now, now },
                    { "compactMode", "false", "appearance", "Use compact mode", now, now },
                    { "animationsEnabled", "true", "appearance", "Enable animations", now, now },
                    // System
                    { "maintenanceMode", "false", "system", "Enable maintenance mode", now, now },
                    { "debugMode", "false", "system", "Enable debug mode", now, now },
                    { "cacheEnabled", "true", "system", "Enable caching", now, now }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "system_settings");
        }
    }
}
