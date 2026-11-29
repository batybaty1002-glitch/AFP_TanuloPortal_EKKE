using System.ComponentModel.DataAnnotations;

namespace TanuloPortal.Models
{
    public class UserLogin
    {
        /// <summary>Felhasználónév vagy e-mail-cím.</summary>
        [Required(ErrorMessage = "A felhasználónév megadása kötelező.")]
        public string Username { get; set; } = string.Empty;

        [Required(ErrorMessage = "A jelszó megadása kötelező.")]
        public string Password { get; set; } = string.Empty;
    }
}
