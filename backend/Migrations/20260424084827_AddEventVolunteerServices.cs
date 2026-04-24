using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddEventVolunteerServices : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EventVolunteerServices",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    EventFunctionId = table.Column<int>(type: "int", nullable: false),
                    ServiceType = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Title = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Description = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    VolunteersNeeded = table.Column<int>(type: "int", nullable: false),
                    VolunteersConfirmed = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    StartTime = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    EndTime = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    EstimatedHours = table.Column<int>(type: "int", nullable: true),
                    SpecialRequirements = table.Column<string>(type: "longtext", nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedByUserId = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventVolunteerServices", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EventVolunteerServices_eventfunctions_EventFunctionId",
                        column: x => x.EventFunctionId,
                        principalTable: "eventfunctions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_EventVolunteerServices_users_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "EventVolunteerServiceApplications",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    EventVolunteerServiceId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    Notes = table.Column<string>(type: "longtext", nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Status = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    AppliedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    ReviewedByUserId = table.Column<int>(type: "int", nullable: true),
                    ReviewedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventVolunteerServiceApplications", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EventVolunteerServiceApplications_EventVolunteerServices_Eve~",
                        column: x => x.EventVolunteerServiceId,
                        principalTable: "EventVolunteerServices",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_EventVolunteerServiceApplications_users_ReviewedByUserId",
                        column: x => x.ReviewedByUserId,
                        principalTable: "users",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_EventVolunteerServiceApplications_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_EventVolunteerServiceApplications_EventVolunteerServiceId",
                table: "EventVolunteerServiceApplications",
                column: "EventVolunteerServiceId");

            migrationBuilder.CreateIndex(
                name: "IX_EventVolunteerServiceApplications_ReviewedByUserId",
                table: "EventVolunteerServiceApplications",
                column: "ReviewedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_EventVolunteerServiceApplications_UserId",
                table: "EventVolunteerServiceApplications",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_EventVolunteerServices_CreatedByUserId",
                table: "EventVolunteerServices",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_EventVolunteerServices_EventFunctionId",
                table: "EventVolunteerServices",
                column: "EventFunctionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EventVolunteerServiceApplications");

            migrationBuilder.DropTable(
                name: "EventVolunteerServices");
        }
    }
}
