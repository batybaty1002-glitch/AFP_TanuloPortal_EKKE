using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using TanuloPortal.Models;

namespace TanuloPortal.Tests;

/// <summary>Feladatok API: jogosultság, CRUD, validáció, felhasználónkénti elkülönítés.</summary>
public class TasksTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public TasksTests(TestWebApplicationFactory factory) => _factory = factory;

    [Theory]
    [InlineData("GET", "/api/tasks")]
    [InlineData("POST", "/api/tasks")]
    [InlineData("PUT", "/api/tasks/1")]
    [InlineData("DELETE", "/api/tasks/1")]
    public async Task Endpoints_WithoutLogin_ReturnUnauthorized(string method, string url)
    {
        var client = _factory.CreateBrowserClient();
        var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (method is "POST" or "PUT")
        {
            request.Content = JsonContent.Create(new { title = "x" });
        }

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task NewUser_HasEmptyTaskList()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var tasks = await (await client.GetAsync("/api/tasks")).ReadAsync<List<TaskItem>>();

        Assert.Empty(tasks);
    }

    [Fact]
    public async Task Create_Read_Update_Delete_FullFlow()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        // Létrehozás
        var create = await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "  Adatbázis ZH  ",
            description = "JOIN-ok",
            status = "planned",
            priority = "High",
            dueDate = "2026-12-10"
        });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var created = await create.ReadAsync<TaskItem>();
        Assert.True(created.Id > 0);
        Assert.Equal("Adatbázis ZH", created.Title); // levágott szóközök
        Assert.Equal("High", created.Priority);
        Assert.Equal(new DateTime(2026, 12, 10), created.DueDate);
        Assert.NotNull(create.Headers.Location);

        // Lekérdezés azonosító alapján
        var single = await (await client.GetAsync($"/api/tasks/{created.Id}")).ReadAsync<TaskItem>();
        Assert.Equal("Adatbázis ZH", single.Title);

        // Módosítás
        var update = await client.PutAsJsonAsync($"/api/tasks/{created.Id}", new
        {
            title = "Adatbázis ZH (módosítva)",
            description = "",
            status = "completed",
            priority = "Normal",
            dueDate = (string?)null
        });
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);

        var afterUpdate = await (await client.GetAsync($"/api/tasks/{created.Id}")).ReadAsync<TaskItem>();
        Assert.Equal("Adatbázis ZH (módosítva)", afterUpdate.Title);
        Assert.Equal("completed", afterUpdate.Status);
        Assert.Null(afterUpdate.DueDate);

        // Törlés
        var delete = await client.DeleteAsync($"/api/tasks/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/tasks/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Create_DefaultsStatusAndPriority()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var created = await (await client.PostAsJsonAsync("/api/tasks", new { title = "Csak cím" })).ReadAsync<TaskItem>();

        Assert.Equal("planned", created.Status);
        Assert.Equal("Normal", created.Priority);
        Assert.Equal(string.Empty, created.Description);
    }

    [Theory]
    [InlineData("", "planned", "Normal")]       // üres cím
    [InlineData("   ", "planned", "Normal")]    // csak szóköz
    [InlineData("Cím", "done", "Normal")]       // érvénytelen állapot
    [InlineData("Cím", "planned", "Hihg")]      // a régi elírt érték (BUG-10)
    [InlineData("Cím", "planned", "Urgent")]    // ismeretlen prioritás
    public async Task Create_InvalidData_ReturnsBadRequest(string title, string status, string priority)
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/tasks", new { title, status, priority });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_NullStatusAndPriority_UsesDefaults()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var json = new StringContent("{\"title\":\"Null mezők\",\"status\":null,\"priority\":null}", Encoding.UTF8, "application/json");

        var response = await client.PostAsync("/api/tasks", json);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.ReadAsync<TaskItem>();
        Assert.Equal("planned", created.Status);
        Assert.Equal("Normal", created.Priority);
    }

    [Theory]
    [InlineData("1999-12-31")]
    [InlineData("2101-01-01")]
    public async Task Create_DueDateOutOfRange_ReturnsBadRequest(string dueDate)
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/tasks", new { title = "Határidő", dueDate });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("2000 és 2100", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Create_MalformedJson_ReturnsHungarianValidationError()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/tasks", new StringContent("{ title: ", Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Érvénytelen adatok.", body.GetProperty("title").GetString());
        Assert.DoesNotContain("could not be converted", body.ToString());
        Assert.DoesNotContain("invalid start", body.ToString());
    }

    [Fact]
    public async Task Create_TooLongTitle_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/tasks", new { title = new string('x', 201) });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Client_CannotOverrideIdOrOwner()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var created = await (await client.PostAsJsonAsync("/api/tasks", new { title = "Overposting", id = 99999, userId = 12345 })).ReadAsync<TaskItem>();

        Assert.NotEqual(99999, created.Id);
        Assert.NotEqual(12345, created.UserId);
    }

    [Fact]
    public async Task Users_CannotSeeOrModifyEachOthersTasks()
    {
        var alice = _factory.CreateBrowserClient();
        var bob = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(alice);
        await TestHelpers.RegisterAndLoginAsync(bob);

        var aliceTask = await (await alice.PostAsJsonAsync("/api/tasks", new { title = "Alice titkos feladata" })).ReadAsync<TaskItem>();

        var bobList = await (await bob.GetAsync("/api/tasks")).ReadAsync<List<TaskItem>>();
        Assert.DoesNotContain(bobList, t => t.Id == aliceTask.Id);

        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync($"/api/tasks/{aliceTask.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.PutAsJsonAsync($"/api/tasks/{aliceTask.Id}", new { title = "feltörve" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.DeleteAsync($"/api/tasks/{aliceTask.Id}")).StatusCode);

        var stillThere = await (await alice.GetAsync($"/api/tasks/{aliceTask.Id}")).ReadAsync<TaskItem>();
        Assert.Equal("Alice titkos feladata", stillThere.Title);
    }

    [Fact]
    public async Task GetTasks_OpenTasksFirst_ThenByDueDate()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        await client.PostAsJsonAsync("/api/tasks", new { title = "Kész", status = "completed", dueDate = "2026-01-01" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Határidő nélkül" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Később", dueDate = "2026-12-20" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Hamarabb", dueDate = "2026-12-01" });

        var titles = (await (await client.GetAsync("/api/tasks")).ReadAsync<List<TaskItem>>()).Select(t => t.Title).ToList();

        Assert.Equal(new[] { "Hamarabb", "Később", "Határidő nélkül", "Kész" }, titles);
    }

    [Fact]
    public async Task Update_NonExistingTask_ReturnsNotFound()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PutAsJsonAsync("/api/tasks/987654", new { title = "Nincs ilyen" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
