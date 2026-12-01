using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TanuloPortal.Data;
using TanuloPortal.Extensions;
using TanuloPortal.Models;

namespace TanuloPortal.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly PasswordHasher<User> _passwordHasher = new();

        public AuthController(AppDbContext context)
        {
            _context = context;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] UserRegister request)
        {
            var username = request.Username.Trim();
            var usernameLower = username.ToLowerInvariant();
            var email = request.Email.Trim().ToLowerInvariant();

            // A felhasználónév kis- és nagybetűtől függetlenül egyedi ("Anna" = "anna").
            if (await _context.Users.AnyAsync(u => u.Username.ToLower() == usernameLower))
            {
                return Conflict(new { message = "Ez a felhasználónév már foglalt." });
            }

            if (await _context.Users.AnyAsync(u => u.Email == email))
            {
                return Conflict(new { message = "Ezzel az e-mail-címmel már regisztráltak." });
            }

            var user = new User
            {
                Username = username,
                Email = email
            };
            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

            _context.Users.Add(user);

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // Két egyidejű regisztráció esetén az egyedi index véd.
                return Conflict(new { message = "A felhasználónév vagy az e-mail-cím már foglalt." });
            }

            return Ok(new { message = "Sikeres regisztráció! Most már bejelentkezhetsz." });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] UserLogin request)
        {
            var login = request.Username.Trim();
            var loginLower = login.ToLowerInvariant();

            // Felhasználónévvel vagy e-mail-címmel is be lehet jelentkezni.
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == loginLower || u.Email == loginLower);
            if (user == null)
            {
                return Unauthorized(new { message = "Hibás felhasználónév vagy jelszó." });
            }

            var result = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
            if (result == PasswordVerificationResult.Failed)
            {
                return Unauthorized(new { message = "Hibás felhasználónév vagy jelszó." });
            }

            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);
                await _context.SaveChangesAsync();
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new(ClaimTypes.Name, user.Username),
                new(ClaimTypes.Email, user.Email)
            };
            var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);

            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identity),
                new AuthenticationProperties { IsPersistent = true });

            return Ok(new
            {
                message = "Sikeres bejelentkezés!",
                user = new { id = user.Id, username = user.Username, email = user.Email }
            });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Ok(new { message = "Sikeres kijelentkezés." });
        }

        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> Me()
        {
            var userId = User.GetUserId();
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null)
            {
                // A cookie egy már nem létező felhasználóra mutat (pl. törölt adatbázis).
                await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                return Unauthorized(new { message = "A munkamenet lejárt, jelentkezz be újra." });
            }

            return Ok(new { id = user.Id, username = user.Username, email = user.Email });
        }
    }
}
