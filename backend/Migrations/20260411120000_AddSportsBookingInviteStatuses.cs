using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class AddSportsBookingInviteStatuses : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "InviteSentAt",
                table: "bookingconnectedplayers",
                type: "datetime(6)",
                nullable: false,
                defaultValueSql: "CURRENT_TIMESTAMP");

            migrationBuilder.AddColumn<string>(
                name: "InviteStatus",
                table: "bookingconnectedplayers",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Pending");

            migrationBuilder.AddColumn<DateTime?>(
                name: "InviteExpiresAt",
                table: "bookingconnectedplayers",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime?>(
                name: "RespondedAt",
                table: "bookingconnectedplayers",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime?>(
                name: "InviteExpiresAt",
                table: "sportsbookings",
                type: "datetime(6)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InviteSentAt",
                table: "bookingconnectedplayers");

            migrationBuilder.DropColumn(
                name: "InviteStatus",
                table: "bookingconnectedplayers");

            migrationBuilder.DropColumn(
                name: "InviteExpiresAt",
                table: "bookingconnectedplayers");

            migrationBuilder.DropColumn(
                name: "RespondedAt",
                table: "bookingconnectedplayers");

            migrationBuilder.DropColumn(
                name: "InviteExpiresAt",
                table: "sportsbookings");
        }
    }
}
