using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TanuloPortal.Migrations
{
    /// <summary>
    /// A feladatok és az órarendi elemek felhasználóhoz kötése (UserId), határidő a feladatokhoz,
    /// egyedi index a felhasználónévre és az e-mail-címre, valamint a korábbi hibás adatok javítása.
    /// </summary>
    public partial class AddUserOwnership : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "UserId",
                table: "Tasks",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "DueDate",
                table: "Tasks",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UserId",
                table: "TimetableItems",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            // A korábban felvett (gazdátlan) adatok az első regisztrált felhasználóhoz kerülnek, így nem vesznek el.
            migrationBuilder.Sql("UPDATE Tasks SET UserId = COALESCE((SELECT MIN(Id) FROM Users), 0) WHERE UserId = 0;");
            migrationBuilder.Sql("UPDATE TimetableItems SET UserId = COALESCE((SELECT MIN(Id) FROM Users), 0) WHERE UserId = 0;");

            // A régi felületen elírt „Hihg” prioritás javítása.
            migrationBuilder.Sql("UPDATE Tasks SET Priority = 'High' WHERE Priority = 'Hihg';");

            migrationBuilder.CreateIndex(
                name: "IX_Tasks_UserId",
                table: "Tasks",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_TimetableItems_UserId",
                table: "TimetableItems",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Username",
                table: "Users",
                column: "Username",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "IX_Users_Username", table: "Users");
            migrationBuilder.DropIndex(name: "IX_Users_Email", table: "Users");
            migrationBuilder.DropIndex(name: "IX_TimetableItems_UserId", table: "TimetableItems");
            migrationBuilder.DropIndex(name: "IX_Tasks_UserId", table: "Tasks");

            migrationBuilder.DropColumn(name: "UserId", table: "TimetableItems");
            migrationBuilder.DropColumn(name: "DueDate", table: "Tasks");
            migrationBuilder.DropColumn(name: "UserId", table: "Tasks");
        }
    }
}
