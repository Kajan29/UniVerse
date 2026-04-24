using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddHeroLayoutApprovalWorkflow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ApprovalStatus",
                table: "HeroLayouts",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "Draft")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "CreatedByUserId",
                table: "HeroLayouts",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewNotes",
                table: "HeroLayouts",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "ReviewedAtUtc",
                table: "HeroLayouts",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ReviewedByAdminId",
                table: "HeroLayouts",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SubmittedAtUtc",
                table: "HeroLayouts",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UpdatedByUserId",
                table: "HeroLayouts",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_HeroLayouts_ApprovalStatus",
                table: "HeroLayouts",
                column: "ApprovalStatus");

            migrationBuilder.CreateIndex(
                name: "IX_HeroLayouts_CreatedByUserId",
                table: "HeroLayouts",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_HeroLayouts_ReviewedByAdminId",
                table: "HeroLayouts",
                column: "ReviewedByAdminId");

            migrationBuilder.CreateIndex(
                name: "IX_HeroLayouts_UpdatedByUserId",
                table: "HeroLayouts",
                column: "UpdatedByUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_HeroLayouts_admins_ReviewedByAdminId",
                table: "HeroLayouts",
                column: "ReviewedByAdminId",
                principalTable: "admins",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_HeroLayouts_users_CreatedByUserId",
                table: "HeroLayouts",
                column: "CreatedByUserId",
                principalTable: "users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_HeroLayouts_users_UpdatedByUserId",
                table: "HeroLayouts",
                column: "UpdatedByUserId",
                principalTable: "users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_HeroLayouts_admins_ReviewedByAdminId",
                table: "HeroLayouts");

            migrationBuilder.DropForeignKey(
                name: "FK_HeroLayouts_users_CreatedByUserId",
                table: "HeroLayouts");

            migrationBuilder.DropForeignKey(
                name: "FK_HeroLayouts_users_UpdatedByUserId",
                table: "HeroLayouts");

            migrationBuilder.DropIndex(
                name: "IX_HeroLayouts_ApprovalStatus",
                table: "HeroLayouts");

            migrationBuilder.DropIndex(
                name: "IX_HeroLayouts_CreatedByUserId",
                table: "HeroLayouts");

            migrationBuilder.DropIndex(
                name: "IX_HeroLayouts_ReviewedByAdminId",
                table: "HeroLayouts");

            migrationBuilder.DropIndex(
                name: "IX_HeroLayouts_UpdatedByUserId",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "ApprovalStatus",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "CreatedByUserId",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "ReviewNotes",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "ReviewedAtUtc",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "ReviewedByAdminId",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "SubmittedAtUtc",
                table: "HeroLayouts");

            migrationBuilder.DropColumn(
                name: "UpdatedByUserId",
                table: "HeroLayouts");
        }
    }
}
