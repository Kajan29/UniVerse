using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class AddEventEnhancements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "eventfunctions",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "Planning",
                oldClrType: typeof(string),
                oldType: "varchar(30)",
                oldMaxLength: 30)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "eventfunctions",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(500)",
                oldMaxLength: 500)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "eventfunctions",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "Other")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "CloudinaryPublicId",
                table: "eventfunctions",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "EndDate",
                table: "eventfunctions",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImageUrl",
                table: "eventfunctions",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<bool>(
                name: "IsFeatured",
                table: "eventfunctions",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsPublic",
                table: "eventfunctions",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<int>(
                name: "MaxAttendees",
                table: "eventfunctions",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "RegistrationDeadline",
                table: "eventfunctions",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "RegistrationRequired",
                table: "eventfunctions",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "ThumbnailUrl",
                table: "eventfunctions",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "eventfunctions",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "eventregistrations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    EventFunctionId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    RegisteredAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    Status = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: false, defaultValue: "Registered")
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    AttendedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    Notes = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_eventregistrations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_eventregistrations_eventfunctions_EventFunctionId",
                        column: x => x.EventFunctionId,
                        principalTable: "eventfunctions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_eventregistrations_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_eventfunctions_Category",
                table: "eventfunctions",
                column: "Category");

            migrationBuilder.CreateIndex(
                name: "IX_eventfunctions_EventDate",
                table: "eventfunctions",
                column: "EventDate");

            migrationBuilder.CreateIndex(
                name: "IX_eventfunctions_Status",
                table: "eventfunctions",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_eventregistrations_EventFunctionId_UserId",
                table: "eventregistrations",
                columns: new[] { "EventFunctionId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_eventregistrations_RegisteredAt",
                table: "eventregistrations",
                column: "RegisteredAt");

            migrationBuilder.CreateIndex(
                name: "IX_eventregistrations_UserId",
                table: "eventregistrations",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "eventregistrations");

            migrationBuilder.DropIndex(
                name: "IX_eventfunctions_Category",
                table: "eventfunctions");

            migrationBuilder.DropIndex(
                name: "IX_eventfunctions_EventDate",
                table: "eventfunctions");

            migrationBuilder.DropIndex(
                name: "IX_eventfunctions_Status",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "Category",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "CloudinaryPublicId",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "EndDate",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "ImageUrl",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "IsFeatured",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "IsPublic",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "MaxAttendees",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "RegistrationDeadline",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "RegistrationRequired",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "ThumbnailUrl",
                table: "eventfunctions");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "eventfunctions");

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "eventfunctions",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(30)",
                oldMaxLength: 30,
                oldDefaultValue: "Planning")
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "eventfunctions",
                type: "varchar(500)",
                maxLength: 500,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(1000)",
                oldMaxLength: 1000)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");
        }
    }
}
