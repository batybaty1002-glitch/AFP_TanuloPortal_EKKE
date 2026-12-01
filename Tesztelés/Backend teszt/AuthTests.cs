using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TanuloPortal.Tests;

/// <summary>Regisztráció, bejelentkezés, kijelentkezés, munkamenet.</summary>
public class AuthTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public AuthTests(TestWebApplicationFactory factory) => _factory = factory;

    [Fact]
    public async Task Register_ValidData_ReturnsOk()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();

        var response = await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("Sikeres regisztráció", await response.MessageAsync());
    }

    [Fact]
    public async Task Register_DuplicateUsername_ReturnsConflict()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        var response = await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = "masik_" + user.Email, password = user.Password });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains("felhasználónév", await response.MessageAsync());
    }

    [Fact]
    public async Task Register_DuplicateEmail_CaseInsensitive_ReturnsConflict()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        var response = await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username + "x", email = user.Email.ToUpperInvariant(), password = user.Password });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Register_DuplicateUsername_DifferentCase_ReturnsConflict()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        // BUG-33: "Anna" és "anna" nem lehet két külön fiók
        var response = await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username.ToUpperInvariant(), email = "masik_" + user.Email, password = user.Password });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData("ab", "jo@example.com", "Teszt123")]          // túl rövid felhasználónév
    [InlineData("rossz nev", "jo@example.com", "Teszt123")]   // szóköz a névben
    [InlineData("jonev", "nem-email", "Teszt123")]            // érvénytelen e-mail
    [InlineData("jonev", "valaki@domain", "Teszt123")]        // pont nélküli domain (BUG-39)
    [InlineData("jonev", "jo@example.com", "123")]            // túl rövid jelszó
    [InlineData("", "", "")]                                  // minden üres (BUG-14)
    public async Task Register_InvalidData_ReturnsBadRequest(string username, string email, string password)
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.PostAsJsonAsync("/api/auth/register", new { username, email, password });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_WithUsername_SetsAuthCookie()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        var response = await client.PostAsJsonAsync("/api/auth/login", new { username = user.Username, password = user.Password });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.TryGetValues("Set-Cookie", out var cookies));
        var cookie = Assert.Single(cookies!, c => c.StartsWith("TanuloPortal.Auth="));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Login_WithEmail_Works()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        var response = await client.PostAsJsonAsync("/api/auth/login", new { username = user.Email, password = user.Password });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Login_UsernameIsCaseInsensitive()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        var response = await client.PostAsJsonAsync("/api/auth/login", new { username = user.Username.ToUpperInvariant(), password = user.Password });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Login_WrongPassword_ReturnsUnauthorized()
    {
        var client = _factory.CreateBrowserClient();
        var user = TestHelpers.NewUser();
        await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });

        var response = await client.PostAsJsonAsync("/api/auth/login", new { username = user.Username, password = "rossz-jelszo" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains("Hibás felhasználónév vagy jelszó", await response.MessageAsync());
    }

    [Fact]
    public async Task Login_UnknownUser_ReturnsUnauthorized()
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { username = "nemletezik_" + Guid.NewGuid().ToString("N"), password = "barmi123" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_WithoutLogin_ReturnsUnauthorized()
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_AfterLogin_ReturnsCurrentUser()
    {
        var client = _factory.CreateBrowserClient();
        var user = await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await response.ReadAsync<JsonElement>();
        Assert.Equal(user.Username, me.GetProperty("username").GetString());
        Assert.Equal(user.Email, me.GetProperty("email").GetString());
        Assert.False(me.TryGetProperty("passwordHash", out _), "A jelszó-hash nem kerülhet ki a kliensre.");
    }

    [Fact]
    public async Task Logout_ClearsSession()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var logout = await client.PostAsync("/api/auth/logout", null);
        var me = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, logout.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);
    }
}
