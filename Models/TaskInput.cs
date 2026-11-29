using System.ComponentModel.DataAnnotations;

namespace TanuloPortal.Models
{
    /// <summary>A kliens által küldött feladat-adatok (létrehozás / módosítás).
    /// Külön osztály, hogy a kliens ne tudja átírni az Id-t vagy a UserId-t.</summary>
    public class TaskInput
    {
        [Required(ErrorMessage = "A feladat címe kötelező.")]
        [StringLength(200, ErrorMessage = "A cím legfeljebb 200 karakter lehet.")]
        public string Title { get; set; } = string.Empty;

        [StringLength(2000, ErrorMessage = "A leírás legfeljebb 2000 karakter lehet.")]
        public string? Description { get; set; }

        [RegularExpression("^(planned|in-progress|completed)$", ErrorMessage = "Érvénytelen állapot (planned, in-progress vagy completed).")]
        public string Status { get; set; } = "planned";

        [RegularExpression("^(Low|Normal|High)$", ErrorMessage = "Érvénytelen prioritás (Low, Normal vagy High).")]
        public string Priority { get; set; } = "Normal";

        public DateTime? DueDate { get; set; }
    }
}
