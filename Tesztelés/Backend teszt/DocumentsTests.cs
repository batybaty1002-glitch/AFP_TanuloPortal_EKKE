using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using TanuloPortal.Models;

namespace TanuloPortal.Tests;

/// <summary>Dokumentumtár API: jogosultság, feltöltés, letöltés, módosítás, törlés, validáció, felhasználónkénti elkülönítés.</summary>
public class DocumentsTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public DocumentsTests(TestWebApplicationFactory factory) => _factory = factory;

    /// <summary>Multipart feltöltés összeállítása, opcionális fájllal.</summary>
    private static MultipartFormDataContent UploadForm(
        string? title,
        string? subjectName = null,
        string? noteContent = null,
        string? fileName = null,
        string fileContent = "Teszt jegyzet tartalma",
        string contentType = "text/plain")
    {
        var form = new MultipartFormDataContent();
        if (title != null) form.Add(new StringContent(title), "title");
        if (subjectName != null) form.Add(new StringContent(subjectName), "subjectName");
        if (noteContent != null) form.Add(new StringContent(noteContent), "noteContent");
        if (fileName != null)
        {
            var file = new ByteArrayContent(Encoding.UTF8.GetBytes(fileContent));
            file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
            form.Add(file, "file", fileName);
        }
        return form;
    }

    private static async Task<StudyDocument> UploadAsync(HttpClient client, MultipartFormDataContent form)
    {
        var response = await client.PostAsync("/api/documents/upload", form);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await response.ReadAsync<StudyDocument>();
    }

    [Theory]
    [InlineData("GET", "/api/documents")]
    [InlineData("GET", "/api/documents/1")]
    [InlineData("GET", "/api/documents/1/download")]
    [InlineData("POST", "/api/documents")]
    [InlineData("POST", "/api/documents/upload")]
    [InlineData("PUT", "/api/documents/1")]
    [InlineData("DELETE", "/api/documents/1")]
    public async Task Endpoints_WithoutLogin_ReturnUnauthorized(string method, string url)
    {
        var client = _factory.CreateBrowserClient();
        var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (url.EndsWith("/upload"))
        {
            request.Content = UploadForm("x", noteContent: "y");
        }
        else if (method is "POST" or "PUT")
        {
            request.Content = JsonContent.Create(new { id = 1, title = "x", noteContent = "y" });
        }

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task NewUser_HasEmptyDocumentList()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var documents = await (await client.GetAsync("/api/documents")).ReadAsync<List<StudyDocument>>();

        Assert.Empty(documents);
    }

    [Fact]
    public async Task Upload_NoteOnly_Read_Update_Delete_FullFlow()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var me = await (await client.GetAsync("/api/auth/me")).ReadAsync<MeResponse>();

        // Feltöltés fájl nélkül, csak jegyzettel
        var created = await UploadAsync(client, UploadForm("  SQL jegyzet  ", subjectName: "  Adatbázisok  ", noteContent: "JOIN fajták"));
        Assert.True(created.Id > 0);
        Assert.Equal("SQL jegyzet", created.Title);          // levágott szóközök
        Assert.Equal("Adatbázisok", created.SubjectName);
        Assert.Equal("JOIN fajták", created.NoteContent);
        Assert.Null(created.FileName);
        Assert.Equal(me.Id, created.UserId);                  // a bejelentkezett felhasználóhoz rendelve

        // Lekérdezés azonosító alapján
        var single = await (await client.GetAsync($"/api/documents/{created.Id}")).ReadAsync<StudyDocument>();
        Assert.Equal("SQL jegyzet", single.Title);

        // Módosítás
        var update = await client.PutAsJsonAsync($"/api/documents/{created.Id}", new
        {
            id = created.Id,
            title = "SQL jegyzet (javítva)",
            subjectName = "",
            noteContent = "INNER, LEFT, RIGHT JOIN"
        });
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);

        var updated = await (await client.GetAsync($"/api/documents/{created.Id}")).ReadAsync<StudyDocument>();
        Assert.Equal("SQL jegyzet (javítva)", updated.Title);
        Assert.Null(updated.SubjectName);                     // üres tantárgy -> null
        Assert.Equal("INNER, LEFT, RIGHT JOIN", updated.NoteContent);

        // Fájl nélküli dokumentum nem tölthető le
        var download = await client.GetAsync($"/api/documents/{created.Id}/download");
        Assert.Equal(HttpStatusCode.BadRequest, download.StatusCode);
        Assert.Contains("nincs csatolt fájl", await download.MessageAsync());

        // Törlés
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/documents/{created.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/documents/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Upload_WithFile_CanBeDownloaded_AndDeleteRemovesFile()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var created = await UploadAsync(client, UploadForm("Előadás", fileName: "eloadas.txt", fileContent: "Normalizálás: 1NF, 2NF, 3NF"));
        Assert.Equal("eloadas.txt", created.FileName);
        Assert.False(string.IsNullOrWhiteSpace(created.StoredFileName));
        Assert.NotEqual("eloadas.txt", created.StoredFileName); // egyedi néven tárolódik
        Assert.True(created.FileSize > 0);

        var download = await client.GetAsync($"/api/documents/{created.Id}/download");
        Assert.Equal(HttpStatusCode.OK, download.StatusCode);
        Assert.Equal("Normalizálás: 1NF, 2NF, 3NF", await download.Content.ReadAsStringAsync());
        var disposition = download.Content.Headers.ContentDisposition;
        Assert.NotNull(disposition);
        Assert.Contains("eloadas.txt", disposition!.FileNameStar ?? disposition.FileName ?? "");

        var contentRoot = _factory.Services.GetRequiredService<IWebHostEnvironment>().ContentRootPath;
        var storedPath = Path.Combine(contentRoot, "App_Data", "uploads", created.StoredFileName!);
        Assert.True(File.Exists(storedPath));

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/documents/{created.Id}")).StatusCode);

        // A tárolt fájl is törlődött a tárhelyről
        Assert.False(File.Exists(storedPath));
    }

    [Fact]
    public async Task Upload_WithoutTitle_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/documents/upload", UploadForm("   ", noteContent: "valami"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("A cím megadása kötelező.", await response.MessageAsync());
    }

    [Fact]
    public async Task Upload_WithoutNoteAndFile_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/documents/upload", UploadForm("Üres dokumentum"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Adj meg jegyzetszöveget vagy tölts fel egy fájlt.", await response.MessageAsync());
    }

    [Theory]
    [InlineData("virus.exe")]
    [InlineData("prezentacio.pptx")]
    [InlineData("nincs-kiterjesztes")]
    public async Task Upload_UnsupportedFileType_ReturnsBadRequest(string fileName)
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/documents/upload", UploadForm("Rossz fájl", fileName: fileName, contentType: "application/octet-stream"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Nem támogatott fájltípus", await response.MessageAsync());
    }

    [Fact]
    public async Task Update_WithEmptyTitle_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var created = await UploadAsync(client, UploadForm("Eredeti cím", noteContent: "x"));

        var response = await client.PutAsJsonAsync($"/api/documents/{created.Id}", new { id = created.Id, title = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var unchanged = await (await client.GetAsync($"/api/documents/{created.Id}")).ReadAsync<StudyDocument>();
        Assert.Equal("Eredeti cím", unchanged.Title);
    }

    [Fact]
    public async Task Update_NonExistingDocument_ReturnsNotFound()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PutAsJsonAsync("/api/documents/987654", new { id = 987654, title = "Nincs ilyen" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetDocuments_FiltersBySubjectAndSearch_NewestFirst()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        await UploadAsync(client, UploadForm("Régebbi", subjectName: "Matek", noteContent: "deriválás"));
        await UploadAsync(client, UploadForm("Újabb", subjectName: "Matek", noteContent: "integrálás"));
        await UploadAsync(client, UploadForm("Más tárgy", subjectName: "Történelem", noteContent: "1848"));

        var all = await (await client.GetAsync("/api/documents")).ReadAsync<List<StudyDocument>>();
        Assert.Equal(new[] { "Más tárgy", "Újabb", "Régebbi" }, all.Select(d => d.Title));

        var math = await (await client.GetAsync("/api/documents?subject=matek")).ReadAsync<List<StudyDocument>>();
        Assert.Equal(new[] { "Újabb", "Régebbi" }, math.Select(d => d.Title));

        var search = await (await client.GetAsync("/api/documents?search=INTEGR")).ReadAsync<List<StudyDocument>>();
        Assert.Equal("Újabb", Assert.Single(search).Title);
    }

    [Fact]
    public async Task Users_CannotSeeDownloadModifyOrDeleteEachOthersDocuments()
    {
        var alice = _factory.CreateBrowserClient();
        var bob = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(alice);
        await TestHelpers.RegisterAndLoginAsync(bob);
        var bobMe = await (await bob.GetAsync("/api/auth/me")).ReadAsync<MeResponse>();

        var aliceDoc = await UploadAsync(alice, UploadForm("Alice titkos jegyzete", fileName: "titok.txt", fileContent: "titkos tartalom"));

        // Bob listájában nem szerepel, akkor sem, ha a régi userId paraméterrel próbálkozik
        var bobList = await (await bob.GetAsync("/api/documents")).ReadAsync<List<StudyDocument>>();
        Assert.DoesNotContain(bobList, d => d.Id == aliceDoc.Id);
        var bobListWithParam = await (await bob.GetAsync($"/api/documents?userId={aliceDoc.UserId}")).ReadAsync<List<StudyDocument>>();
        Assert.DoesNotContain(bobListWithParam, d => d.Id == aliceDoc.Id);

        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync($"/api/documents/{aliceDoc.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync($"/api/documents/{aliceDoc.Id}/download")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.PutAsJsonAsync($"/api/documents/{aliceDoc.Id}", new { id = aliceDoc.Id, title = "feltörve" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.DeleteAsync($"/api/documents/{aliceDoc.Id}")).StatusCode);

        // Feltöltéskor a küldött userId nem számít: Bob dokumentuma Bobhoz kerül
        var form = UploadForm("Bob jegyzete", noteContent: "x");
        form.Add(new StringContent(aliceDoc.UserId.ToString()!), "userId");
        var bobDoc = await UploadAsync(bob, form);
        Assert.Equal(bobMe.Id, bobDoc.UserId);

        var stillThere = await (await alice.GetAsync($"/api/documents/{aliceDoc.Id}")).ReadAsync<StudyDocument>();
        Assert.Equal("Alice titkos jegyzete", stillThere.Title);

        // Takarítás: a feltöltött fájl ne maradjon a tárhelyen
        await alice.DeleteAsync($"/api/documents/{aliceDoc.Id}");
    }

    private record MeResponse(int Id, string Username, string Email);
}
