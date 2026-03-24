using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    /// <inheritdoc />
    public partial class AddActivityParticipantsAndActivityType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ActivityType",
                table: "eventactivities",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Group")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "MaxParticipants",
                table: "eventactivities",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "activityparticipants",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    EventActivityId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    JoinedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    Status = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Notes = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_activityparticipants", x => x.Id);
                    table.ForeignKey(
                        name: "FK_activityparticipants_eventactivities_EventActivityId",
                        column: x => x.EventActivityId,
                        principalTable: "eventactivities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_activityparticipants_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_activityparticipants_EventActivityId_UserId",
                table: "activityparticipants",
                columns: new[] { "EventActivityId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_activityparticipants_UserId",
                table: "activityparticipants",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "activityparticipants");

            migrationBuilder.DropColumn(
                name: "ActivityType",
                table: "eventactivities");

            migrationBuilder.DropColumn(
                name: "MaxParticipants",
                table: "eventactivities");
        }
    }
}
