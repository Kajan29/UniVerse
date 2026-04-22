using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSupportTicketFollowUpLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FollowUpReason",
                table: "SupportTickets",
                type: "varchar(1200)",
                maxLength: 1200,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "ParentTicketId",
                table: "SupportTickets",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_ParentTicketId",
                table: "SupportTickets",
                column: "ParentTicketId");

            migrationBuilder.AddForeignKey(
                name: "FK_SupportTickets_SupportTickets_ParentTicketId",
                table: "SupportTickets",
                column: "ParentTicketId",
                principalTable: "SupportTickets",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SupportTickets_SupportTickets_ParentTicketId",
                table: "SupportTickets");

            migrationBuilder.DropIndex(
                name: "IX_SupportTickets_ParentTicketId",
                table: "SupportTickets");

            migrationBuilder.DropColumn(
                name: "FollowUpReason",
                table: "SupportTickets");

            migrationBuilder.DropColumn(
                name: "ParentTicketId",
                table: "SupportTickets");
        }
    }
}
