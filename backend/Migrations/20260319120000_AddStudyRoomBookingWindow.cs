using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVerse.Api.Migrations.AppDb
{
    [DbContext(typeof(UniVerse.Api.Data.AppDbContext))]
    [Migration("20260319120000_AddStudyRoomBookingWindow")]
    public partial class AddStudyRoomBookingWindow : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AvailableFromMinutes",
                table: "StudyRoomLayouts",
                type: "int",
                nullable: false,
                defaultValue: 540);

            migrationBuilder.AddColumn<int>(
                name: "AvailableToMinutes",
                table: "StudyRoomLayouts",
                type: "int",
                nullable: false,
                defaultValue: 1020);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AvailableFromMinutes",
                table: "StudyRoomLayouts");

            migrationBuilder.DropColumn(
                name: "AvailableToMinutes",
                table: "StudyRoomLayouts");
        }
    }
}
