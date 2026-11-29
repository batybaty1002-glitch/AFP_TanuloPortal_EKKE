using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TanuloPortal.Tests;

public static class TestHelpers
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private static int _counter;

    public static (string Username, string Email, string Password) NewUser()
    {
        var id = $"{DateTime.UtcNow.Ticks % 100000000}{Interlocked.Increment(ref _counter)}";
        return ($"user_{id}", $"user_{id}@example.com", "Teszt123!");
    }

    /// <summary>Új felhasználó regisztrálása és bejelentkeztetése; a kliens ezután tárolja a cookie-t.</summary>
    public static async Task<(string Username, string Email, string Password)> RegisterAndLoginAsync(HttpClient client)
    {
        var user = NewUser();
        var reg = await client.PostAsJsonAsync("/api/auth/register", new { username = user.Username, email = user.Email, password = user.Password });
        Assert.Equal(HttpStatusCode.OK, reg.StatusCode);

        var login = await client.PostAsJsonAsync("/api/auth/login", new { username = user.Username, password = user.Password });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        return user;
    }

    public static async Task<T> ReadAsync<T>(this HttpResponseMessage response)
    {
        var value = await response.Content.ReadFromJsonAsync<T>(Json);
        Assert.NotNull(value);
        return value!;
    }

    public static async Task<string> MessageAsync(this HttpResponseMessage response)
    {
        var doc = await response.Content.ReadFromJsonAsync<JsonElement>(Json);
        return doc.TryGetProperty("message", out var m) ? m.GetString() ?? "" : doc.ToString();
    }
}
