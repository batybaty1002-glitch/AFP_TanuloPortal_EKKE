using System.ComponentModel.DataAnnotations;

namespace TanuloPortal.Models
{
    /// <summary>A kliens által küldött feladat-adatok (létrehozás / módosítás).
    /// Külön osztály, hogy a kliens ne tudja átírni az Id-t vagy a UserId-t.</summary>
    public class TaskInput : IValidatableObject
    {
        [Required(ErrorMessage = "A feladat címe kötelező.")]
        [StringLength(200, ErrorMessage = "A cím legfeljebb 200 karakter lehet.")]
        public string Title { get; set; } = string.Empty;

        [StringLength(2000, ErrorMessage = "A leírás legfeljebb 2000 karakter lehet.")]
        public string? Description { get; set; }

        [RegularExpression("^(planned|in-progress|completed)$", ErrorMessage = "Érvénytelen állapot (planned, in-progress vagy completed).")]
        public string? Status { get; set; } = "planned";

        [RegularExpression("^(Low|Normal|High)$", ErrorMessage = "Érvénytelen prioritás (Low, Normal vagy High).")]
        public string? Priority { get; set; } = "Normal";

        public DateTime? DueDate { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if (DueDate.HasValue && (DueDate.Value.Year < 2000 || DueDate.Value.Year > 2100))
            {
                yield return new ValidationResult("A határidő 2000 és 2100 közötti dátum lehet.", new[] { nameof(DueDate) });
            }
        }
    }
}
