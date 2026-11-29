namespace TanuloPortal.Services;

/// <summary>Felhasználónak megjeleníthető hiba az AI szolgáltatásból, a megfelelő HTTP státuszkóddal.</summary>
public class AiServiceException : Exception
{
    public int StatusCode { get; }

    public AiServiceException(string message, int statusCode = StatusCodes.Status502BadGateway, Exception? inner = null)
        : base(message, inner)
    {
        StatusCode = statusCode;
    }
}
