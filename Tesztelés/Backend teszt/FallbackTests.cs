using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TanuloPortal.Tests;

/// <summary>Statikus fájlok kiszolgálása és az ismeretlen címek kezelése (404).</summary>
public class FallbackTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public FallbackTests(TestWebApplicationFactory factory) => _factory = factory;

    [Fact]
    public async Task Root_ServesIndexHtml()
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.GetAsync("/");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("Minden, ami a tanuláshoz kell", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("/fooldal.html")]
    [InlineData("/css/style.css")]
    [InlineData("/js/utils.js")]
    public async Task StaticFiles_AreServed(string path)
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task UnknownPage_Returns404Html()
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.GetAsync("/nincs-ilyen-oldal.html");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("Az oldal nem található", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task UnknownApiEndpoint_Returns404Json()
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.GetAsync("/api/nincs-ilyen");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("A kért végpont nem található.", body.GetProperty("message").GetString());
    }
}
