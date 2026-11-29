using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TanuloPortal.Services;

namespace TanuloPortal.Tests;

/// <summary>
/// A valódi alkalmazást indítja el memóriában (TestServer), egy saját, ideiglenes SQLite adatbázissal
/// és egy hamis AI-szolgáltatással (így a tesztekhez nem kell internet és Groq API-kulcs).
/// </summary>
public class TestWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"tanuloportal-test-{Guid.NewGuid():N}.db");

    public FakeAiService FakeAi { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = $"Data Source={_dbPath}",
                ["GroqSettings:ApiKey"] = "teszt-kulcs"
            });
        });

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IAiService>();
            services.AddSingleton<IAiService>(FakeAi);
        });
    }

    /// <summary>Cookie-kat kezelő kliens (minden híváskor új "böngésző").</summary>
    public HttpClient CreateBrowserClient() =>
        CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true, AllowAutoRedirect = false });

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        SqliteConnection.ClearAllPools();
        foreach (var file in new[] { _dbPath, _dbPath + "-shm", _dbPath + "-wal" })
        {
            try { File.Delete(file); } catch { /* nem kritikus */ }
        }
    }
}
