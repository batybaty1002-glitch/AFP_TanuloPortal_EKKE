using Microsoft.EntityFrameworkCore;
using TanuloPortal.Models;

namespace TanuloPortal.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<TaskItem> Tasks { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<TimeTableItem> TimeTableItems { get; set; }
<<<<<<< HEAD
=======
        public DbSet<StudyDocument> StudyDocuments { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<TimeTableItem>()
                .ToTable("TimetableItems");
        }
    }
>>>>>>> 3243486 (dokumentumtar: StudyDocuments DbSet hozzaadasa AppDbContexthez)

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>(entity =>
            {
                entity.HasIndex(u => u.Username).IsUnique();
                entity.HasIndex(u => u.Email).IsUnique();
            });

            modelBuilder.Entity<TaskItem>(entity =>
            {
                entity.HasIndex(t => t.UserId);
            });

            modelBuilder.Entity<TimeTableItem>(entity =>
            {
                // A tábla a korábbi migrációban "TimetableItems" néven jött létre.
                entity.ToTable("TimetableItems");
                entity.HasIndex(t => t.UserId);
            });
        }
    }
}
