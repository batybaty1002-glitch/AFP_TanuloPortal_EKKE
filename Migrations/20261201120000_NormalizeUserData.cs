using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TanuloPortal.Migrations
{
    /// <summary>
    /// Adattisztítás (a modell nem változik):
    /// 1. a felhasználónév kis- és nagybetűtől függetlenül egyedi legyen ("Anna" = "anna");
    /// 2. a 2.0 előtt, ellenőrzés nélkül felvett órarendi időpontok egységes ÓÓ:PP formátumra hozása ("8:00" -> "08:00").
    /// </summary>
    public partial class NormalizeUserData : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Ha egy régi adatbázisban már van csak kis- és nagybetűben eltérő név, a későbbi fiók nevéhez
            // hozzáfűzzük az azonosítóját, hogy az egyedi index létrehozható legyen (e-maillel továbbra is be tud lépni).
            migrationBuilder.Sql(
                "UPDATE Users SET Username = Username || '_' || Id " +
                "WHERE Id NOT IN (SELECT MIN(Id) FROM Users GROUP BY lower(Username));");

            migrationBuilder.Sql("CREATE UNIQUE INDEX IF NOT EXISTS IX_Users_Username_NoCase ON Users (lower(Username));");

            migrationBuilder.Sql(
                "UPDATE TimetableItems SET StartTime = '0' || StartTime " +
                "WHERE length(StartTime) = 4 AND substr(StartTime, 2, 1) = ':';");
            migrationBuilder.Sql(
                "UPDATE TimetableItems SET EndTime = '0' || EndTime " +
                "WHERE length(EndTime) = 4 AND substr(EndTime, 2, 1) = ':';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP INDEX IF EXISTS IX_Users_Username_NoCase;");
        }
    }
}
