using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TanuloPortal.Data;
using TanuloPortal.Models;
using TanuloPortal.Services;

var builder = WebApplication.CreateBuilder(args);

// ---------- Adatbázis (SQLite + EF Core) ----------
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection") ?? "Data Source=tanuloportal.db"));


builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "TanuloPortal.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.ExpireTimeSpan = TimeSpan.FromDays(7);
        options.SlidingExpiration = true;

        // API-hívásoknál ne átirányítás, hanem 401 / 403 státuszkód menjen vissza.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();

// ---------- AI szolgáltatás (Groq) ----------
builder.Services.Configure<GroqSettings>(builder.Configuration.GetSection("GroqSettings"));
builder.Services.AddHttpClient<IAiService, AiService>(client =>
{
    client.BaseAddress = new Uri("https://api.groq.com/openai/v1/");
    client.Timeout = TimeSpan.FromSeconds(90);
});

// ---------- Dokumentumtár szolgáltatás ----------
builder.Services.AddScoped<IDocumentStorageService, DocumentStorageService>();

builder.Services
    .AddControllers(options =>
    {
        // A nem nullázható string mezők ne kapjanak automatikus (angol üzenetű) [Required] ellenőrzést;
        // a kötelező mezőket a DTO-k magyar üzenetű [Required] attribútumai jelölik.
        options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        // Egységes, magyar nyelvű 400-as válasz validációs és formátumhibákra.
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState
                .Where(entry => entry.Value is { Errors.Count: > 0 })
                .ToDictionary(
                    entry => string.IsNullOrEmpty(entry.Key) ? "request" : entry.Key,
                    entry => entry.Value!.Errors.Select(e => TranslateModelError(entry.Key, e.ErrorMessage)).Distinct().ToArray());

            return new BadRequestObjectResult(new ValidationProblemDetails(errors)
            {
                Title = "Érvénytelen adatok.",
                Status = StatusCodes.Status400BadRequest
            });
        };
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Induláskor az adatbázis automatikusan a legfrissebb migrációra frissül.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseDefaultFiles();   // a "/" kérésre az index.html töltődik be
app.UseStaticFiles(new StaticFileOptions
{
    // A böngésző minden betöltéskor ellenőrzi, változott-e a fájl, így nem ragad be régi JS/CSS.
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "no-cache"
});

// A routing a statikus fájlok UTÁN jön, hogy a lenti „minden más cím” (fallback) útvonal
// ne nyelje el a létező HTML/CSS/JS fájlokat.
app.UseRouting();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Ismeretlen cím: API-nál JSON hibaüzenet, oldalaknál a 404.html.
app.MapFallback("{*path}", async context =>
{
    context.Response.StatusCode = StatusCodes.Status404NotFound;

    if (context.Request.Path.StartsWithSegments("/api"))
    {
        await context.Response.WriteAsJsonAsync(new { message = "A kért végpont nem található." });
        return;
    }

    var notFoundPage = Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "404.html");
    if (File.Exists(notFoundPage))
    {
        context.Response.ContentType = "text/html; charset=utf-8";
        await context.Response.SendFileAsync(notFoundPage);
    }
});

app.Run();

// A keretrendszer angol nyelvű formátumhibáinak magyarítása (a DTO-k saját üzenetei változatlanok maradnak).
static string TranslateModelError(string key, string message)
{
    if (string.IsNullOrWhiteSpace(message))
        return "Érvénytelen érték.";
    if (message.Contains("non-empty request body", StringComparison.OrdinalIgnoreCase))
        return "Hiányzik a kérés törzse.";
    if (key.StartsWith('$') || message.Contains("JSON", StringComparison.OrdinalIgnoreCase)
        || message.Contains("could not be converted", StringComparison.OrdinalIgnoreCase))
        return "Érvénytelen formátumú adat.";
    if (message.Contains("field is required", StringComparison.OrdinalIgnoreCase))
        return "Hiányzó kötelező mező.";
    return message;
}

// A WebApplicationFactory alapú integrációs tesztekhez szükséges.
public partial class Program { }
