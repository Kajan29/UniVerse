using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using UniVerse.Api.Data;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20260313100000_AddStudyRoomIsActive")]
    /// <inheritdoc />
    public partial class AddStudyRoomIsActive : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "StudyRoomLayouts",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "StudyRoomLayouts");
        }
    }
}
