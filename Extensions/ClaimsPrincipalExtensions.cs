using System.Security.Claims;

namespace TanuloPortal.Extensions
{
    public static class ClaimsPrincipalExtensions
    {
        /// <summary>A bejelentkezett felhasználó azonosítója a cookie-ban tárolt claim alapján.</summary>
        public static int GetUserId(this ClaimsPrincipal user)
        {
            var value = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(value, out var id)
                ? id
                : throw new UnauthorizedAccessException("Nincs bejelentkezett felhasználó.");
        }
    }
}
