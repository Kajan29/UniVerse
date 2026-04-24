using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddActivityRequestsAndVolunteerRequirements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "EstimatedHours",
                table: "eventvolunteeropportunities",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Purpose",
                table: "eventvolunteeropportunities",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "ActivityRequests",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    EventFunctionId = table.Column<int>(type: "int", nullable: false),
                    RequestedByUserId = table.Column<int>(type: "int", nullable: false),
                    ActivityName = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ActivityCategory = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Description = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    StartTime = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    EndTime = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    ActivityType = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    MaxParticipants = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ReviewedByUserId = table.Column<int>(type: "int", nullable: true),
                    ReviewNotes = table.Column<string>(type: "longtext", nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedActivityId = table.Column<int>(type: "int", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    ReviewedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActivityRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ActivityRequests_eventactivities_CreatedActivityId",
                        column: x => x.CreatedActivityId,
                        principalTable: "eventactivities",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ActivityRequests_eventfunctions_EventFunctionId",
                        column: x => x.EventFunctionId,
                        principalTable: "eventfunctions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ActivityRequests_users_RequestedByUserId",
                        column: x => x.RequestedByUserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ActivityRequests_users_ReviewedByUserId",
                        column: x => x.ReviewedByUserId,
                        principalTable: "users",
                        principalColumn: "Id");
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "VolunteerOpportunityRequirements",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    VolunteerOpportunityId = table.Column<int>(type: "int", nullable: false),
                    RequirementName = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Description = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Type = table.Column<string>(type: "longtext", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    IsOptional = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    EventVolunteerOpportunityId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VolunteerOpportunityRequirements", x => x.Id);
                    table.ForeignKey(
                        name: "FK_VolunteerOpportunityRequirements_eventvolunteeropportunities~",
                        column: x => x.EventVolunteerOpportunityId,
                        principalTable: "eventvolunteeropportunities",
                        principalColumn: "Id");
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_ActivityRequests_CreatedActivityId",
                table: "ActivityRequests",
                column: "CreatedActivityId");

            migrationBuilder.CreateIndex(
                name: "IX_ActivityRequests_EventFunctionId",
                table: "ActivityRequests",
                column: "EventFunctionId");

            migrationBuilder.CreateIndex(
                name: "IX_ActivityRequests_RequestedByUserId",
                table: "ActivityRequests",
                column: "RequestedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ActivityRequests_ReviewedByUserId",
                table: "ActivityRequests",
                column: "ReviewedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_VolunteerOpportunityRequirements_EventVolunteerOpportunityId",
                table: "VolunteerOpportunityRequirements",
                column: "EventVolunteerOpportunityId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ActivityRequests");

            migrationBuilder.DropTable(
                name: "VolunteerOpportunityRequirements");

            migrationBuilder.DropColumn(
                name: "EstimatedHours",
                table: "eventvolunteeropportunities");

            migrationBuilder.DropColumn(
                name: "Purpose",
                table: "eventvolunteeropportunities");
        }
    }
}
