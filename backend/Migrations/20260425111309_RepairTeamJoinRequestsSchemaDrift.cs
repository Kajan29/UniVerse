using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations
{
    /// <inheritdoc />
    public partial class RepairTeamJoinRequestsSchemaDrift : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Add missing columns that should have been added in RefactorTeamJoinRequestWorkflow
            migrationBuilder.AddColumn<int>(
                name: "StudentId",
                table: "tm_join_requests",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "StudentName",
                table: "tm_join_requests",
                type: "varchar(120)",
                maxLength: 120,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "StudentNumber",
                table: "tm_join_requests",
                type: "varchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "AdditionalInfo",
                table: "tm_join_requests",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime?>(
                name: "ReviewedAt",
                table: "tm_join_requests",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<int?>(
                name: "ReviewedByUserId",
                table: "tm_join_requests",
                type: "int",
                nullable: true);

            // Create indices
            migrationBuilder.CreateIndex(
                name: "IX_tm_join_requests_StudentId_CreatedAt",
                table: "tm_join_requests",
                columns: new[] { "StudentId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_tm_join_requests_TeamId_StudentId_Status",
                table: "tm_join_requests",
                columns: new[] { "TeamId", "StudentId", "Status" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Drop indices if they exist  
            migrationBuilder.Sql(@"
                ALTER TABLE `tm_join_requests` DROP INDEX `IX_tm_join_requests_StudentId_CreatedAt`;
            ", suppressTransaction: true);

            migrationBuilder.Sql(@"
                ALTER TABLE `tm_join_requests` DROP INDEX `IX_tm_join_requests_TeamId_StudentId_Status`;
            ", suppressTransaction: true);

            migrationBuilder.DropColumn(
                name: "StudentId",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "StudentName",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "StudentNumber",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "AdditionalInfo",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "ReviewedAt",
                table: "tm_join_requests");

            migrationBuilder.DropColumn(
                name: "ReviewedByUserId",
                table: "tm_join_requests");
        }
    }
}
