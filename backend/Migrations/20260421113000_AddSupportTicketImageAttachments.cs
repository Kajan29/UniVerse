using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    public partial class AddSupportTicketImageAttachments : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AttachmentImagePublicId",
                table: "SupportTickets",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "AttachmentImageUrl",
                table: "SupportTickets",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "AttachmentImagePublicId",
                table: "SupportTicketMessages",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "AttachmentImageUrl",
                table: "SupportTicketMessages",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AttachmentImagePublicId",
                table: "SupportTickets");

            migrationBuilder.DropColumn(
                name: "AttachmentImageUrl",
                table: "SupportTickets");

            migrationBuilder.DropColumn(
                name: "AttachmentImagePublicId",
                table: "SupportTicketMessages");

            migrationBuilder.DropColumn(
                name: "AttachmentImageUrl",
                table: "SupportTicketMessages");
        }
    }
}
