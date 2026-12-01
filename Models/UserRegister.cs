using System.ComponentModel.DataAnnotations;

namespace TanuloPortal.Models
{
    public class UserRegister
    {
        [Required(ErrorMessage = "A felhasználónév megadása kötelező.")]
        [StringLength(30, MinimumLength = 3, ErrorMessage = "A felhasználónév 3–30 karakter hosszú lehet.")]
        [RegularExpression(@"^[A-Za-z0-9_.\-]+$", ErrorMessage = "A felhasználónév csak betűt, számot, pontot, kötőjelet és aláhúzást tartalmazhat.")]
        public string Username { get; set; } = string.Empty;

        [Required(ErrorMessage = "Az e-mail-cím megadása kötelező.")]
        [EmailAddress(ErrorMessage = "Érvénytelen e-mail-cím.")]
        [RegularExpression(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", ErrorMessage = "Érvénytelen e-mail-cím.")]
        [StringLength(100, ErrorMessage = "Az e-mail-cím legfeljebb 100 karakter lehet.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "A jelszó megadása kötelező.")]
        [StringLength(100, MinimumLength = 6, ErrorMessage = "A jelszónak legalább 6 karakter hosszúnak kell lennie.")]
        public string Password { get; set; } = string.Empty;
    }
}
