using System.ComponentModel.DataAnnotations;

namespace TanuloPortal.Models
{
    /// <summary>A kliens által küldött órarendi adatok (létrehozás / módosítás).</summary>
    public class TimeTableInput
    {
        [Required(ErrorMessage = "A tantárgy neve kötelező.")]
        [StringLength(100, ErrorMessage = "A tantárgy neve legfeljebb 100 karakter lehet.")]
        public string SubjectName { get; set; } = string.Empty;

        [Range(1, 7, ErrorMessage = "A nap értéke 1 (Hétfő) és 7 (Vasárnap) között lehet.")]
        public int DayOfWeek { get; set; }

        [Required(ErrorMessage = "A kezdési időpont kötelező.")]
        [RegularExpression(@"^([01]\d|2[0-3]):[0-5]\d$", ErrorMessage = "A kezdési időpont formátuma ÓÓ:PP legyen (pl. 08:00).")]
        public string StartTime { get; set; } = string.Empty;

        [Required(ErrorMessage = "A befejezési időpont kötelező.")]
        [RegularExpression(@"^([01]\d|2[0-3]):[0-5]\d$", ErrorMessage = "A befejezési időpont formátuma ÓÓ:PP legyen (pl. 09:40).")]
        public string EndTime { get; set; } = string.Empty;

        [StringLength(50, ErrorMessage = "A terem legfeljebb 50 karakter lehet.")]
        public string? Room { get; set; }

        [StringLength(100, ErrorMessage = "Az oktató neve legfeljebb 100 karakter lehet.")]
        public string? Teacher { get; set; }

        [RegularExpression("^#[0-9A-Fa-f]{6}$", ErrorMessage = "A szín formátuma #RRGGBB legyen.")]
        public string? Color { get; set; }
    }
}
