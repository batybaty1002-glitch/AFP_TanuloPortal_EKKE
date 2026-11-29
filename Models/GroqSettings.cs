namespace TanuloPortal.Models
{
    /// <summary>Az appsettings.json / user-secrets "GroqSettings" szekciója.</summary>
    public class GroqSettings
    {
        public string ApiKey { get; set; } = string.Empty;
        public string Model { get; set; } = "openai/gpt-oss-120b";
    }
}
