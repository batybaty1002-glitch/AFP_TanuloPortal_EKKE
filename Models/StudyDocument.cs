using System.ComponentModel.DataAnnotations;

namespace TanuloPortal.Models
{
    public class StudyDocument
    {
        public int Id { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [MaxLength(120)]
        public string? SubjectName { get; set; }

        // Szabadon írt jegyzet szövege (ha valaki nem fájlt tölt fel, vagy jegyzetet fűz hozzá)
        public string? NoteContent { get; set; }

        // Feltöltött fájl adatai (ha van csatolt fájl)
        [MaxLength(260)]
        public string? FileName { get; set; }

        [MaxLength(260)]
        public string? StoredFileName { get; set; }

        [MaxLength(120)]
        public string? ContentType { get; set; }

        public long FileSize { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Opcionális kapcsolat a User-rel (ha külön auth/felhasználóhoz kötjük később)
        public int? UserId { get; set; }
        public User? User { get; set; }
    }
}