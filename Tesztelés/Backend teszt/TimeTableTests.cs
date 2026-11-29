using System.Net;
using System.Net.Http.Json;
using TanuloPortal.Models;

namespace TanuloPortal.Tests;

/// <summary>Órarend API: CRUD, validáció, ütközésvizsgálat, elkülönítés.</summary>
public class TimeTableTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public TimeTableTests(TestWebApplicationFactory factory) => _factory = factory;

    private static object Lesson(string subject = "Adatbázisok", int day = 1, string start = "10:00", string end = "11:40", string? color = "#6366F1") =>
        new { subjectName = subject, dayOfWeek = day, startTime = start, endTime = end, room = "A-101", teacher = "Dr. Kovács", color };

    [Fact]
    public async Task Get_WithoutLogin_ReturnsUnauthorized()
    {
        var client = _factory.CreateBrowserClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/timetable")).StatusCode);
    }

    [Fact]
    public async Task Create_Update_Delete_FullFlow()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var create = await client.PostAsJsonAsync("/api/timetable", Lesson());
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var created = await create.ReadAsync<TimeTableItem>();
        Assert.Equal("Adatbázisok", created.SubjectName);

        var update = await client.PutAsJsonAsync($"/api/timetable/{created.Id}", Lesson("Adatbázisok II", 2, "12:00", "13:40"));
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);

        var updated = await (await client.GetAsync($"/api/timetable/{created.Id}")).ReadAsync<TimeTableItem>();
        Assert.Equal("Adatbázisok II", updated.SubjectName);
        Assert.Equal(2, updated.DayOfWeek);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/timetable/{created.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/timetable/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Create_WithoutColor_UsesDefault()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var created = await (await client.PostAsJsonAsync("/api/timetable", Lesson(color: null))).ReadAsync<TimeTableItem>();

        Assert.Equal("#6366F1", created.Color);
    }

    [Fact]
    public async Task Get_IsOrderedByDayThenTime()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        await client.PostAsJsonAsync("/api/timetable", Lesson("C", 2, "08:00", "09:00"));
        await client.PostAsJsonAsync("/api/timetable", Lesson("B", 1, "12:00", "13:00"));
        await client.PostAsJsonAsync("/api/timetable", Lesson("A", 1, "08:00", "09:00"));

        var list = await (await client.GetAsync("/api/timetable")).ReadAsync<List<TimeTableItem>>();

        Assert.Equal(new[] { "A", "B", "C" }, list.Select(i => i.SubjectName));
    }

    [Fact]
    public async Task GetByDay_FiltersAndValidates()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        await client.PostAsJsonAsync("/api/timetable", Lesson("Hétfői", 1));
        await client.PostAsJsonAsync("/api/timetable", Lesson("Keddi", 2));

        var monday = await (await client.GetAsync("/api/timetable/day/1")).ReadAsync<List<TimeTableItem>>();
        Assert.Single(monday);
        Assert.Equal("Hétfői", monday[0].SubjectName);

        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/timetable/day/8")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/timetable/day/0")).StatusCode);
    }

    [Theory]
    [InlineData("", 1, "08:00", "09:00")]       // nincs tantárgy
    [InlineData("Matek", 0, "08:00", "09:00")]  // rossz nap
    [InlineData("Matek", 8, "08:00", "09:00")]  // rossz nap
    [InlineData("Matek", 1, "8:00", "09:00")]   // rossz időformátum
    [InlineData("Matek", 1, "25:00", "26:00")]  // nem létező időpont
    [InlineData("Matek", 1, "10:00", "09:00")]  // befejezés a kezdés előtt
    [InlineData("Matek", 1, "10:00", "10:00")]  // nulla hosszú óra
    public async Task Create_InvalidData_ReturnsBadRequest(string subject, int day, string start, string end)
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/timetable", Lesson(subject, day, start, end));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_InvalidColor_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/timetable", Lesson(color: "piros"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_OverlappingLesson_ReturnsConflict()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        await client.PostAsJsonAsync("/api/timetable", Lesson("Matek", 1, "08:00", "09:40"));

        var response = await client.PostAsJsonAsync("/api/timetable", Lesson("Fizika", 1, "09:00", "10:00"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains("Matek", await response.MessageAsync());
    }

    [Fact]
    public async Task Create_AdjacentLessons_AreAllowed()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        await client.PostAsJsonAsync("/api/timetable", Lesson("Matek", 1, "08:00", "09:40"));

        var sameDayAfter = await client.PostAsJsonAsync("/api/timetable", Lesson("Fizika", 1, "09:40", "11:00"));
        var otherDay = await client.PostAsJsonAsync("/api/timetable", Lesson("Kémia", 2, "08:00", "09:40"));

        Assert.Equal(HttpStatusCode.Created, sameDayAfter.StatusCode);
        Assert.Equal(HttpStatusCode.Created, otherDay.StatusCode);
    }

    [Fact]
    public async Task Update_SameLesson_DoesNotConflictWithItself()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var created = await (await client.PostAsJsonAsync("/api/timetable", Lesson("Matek", 1, "08:00", "09:40"))).ReadAsync<TimeTableItem>();

        var response = await client.PutAsJsonAsync($"/api/timetable/{created.Id}", Lesson("Matek", 1, "08:30", "10:00"));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Users_HaveSeparateTimetables_AndNoCrossConflicts()
    {
        var alice = _factory.CreateBrowserClient();
        var bob = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(alice);
        await TestHelpers.RegisterAndLoginAsync(bob);

        var aliceLesson = await (await alice.PostAsJsonAsync("/api/timetable", Lesson("Alice órája", 3, "10:00", "12:00"))).ReadAsync<TimeTableItem>();

        // Bob ugyanarra az idősávra vehet fel órát (nem ütközik Alice órájával)
        Assert.Equal(HttpStatusCode.Created, (await bob.PostAsJsonAsync("/api/timetable", Lesson("Bob órája", 3, "10:00", "12:00"))).StatusCode);

        var bobList = await (await bob.GetAsync("/api/timetable")).ReadAsync<List<TimeTableItem>>();
        Assert.DoesNotContain(bobList, i => i.Id == aliceLesson.Id);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.DeleteAsync($"/api/timetable/{aliceLesson.Id}")).StatusCode);
    }
}
