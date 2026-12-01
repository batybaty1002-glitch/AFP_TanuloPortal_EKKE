using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using TanuloPortal.Models;
using TanuloPortal.Services;

namespace TanuloPortal.Tests;

/// <summary>AI végpontok (hamis AI-szolgáltatással): validáció, fájlfeltöltés, hibakezelés.</summary>
public class AiControllerTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public AiControllerTests(TestWebApplicationFactory factory) => _factory = factory;

    private static MultipartFormDataContent FileForm(string fileName, string content, int questionCount = 3)
    {
        var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(Encoding.UTF8.GetBytes(content));
        file.Headers.ContentType = new MediaTypeHeaderValue("text/plain");
        form.Add(file, "file", fileName);
        form.Add(new StringContent(questionCount.ToString()), "questionCount");
        return form;
    }

    [Fact]
    public async Task Quiz_WithoutLogin_ReturnsUnauthorized()
    {
        var client = _factory.CreateBrowserClient();

        var response = await client.PostAsJsonAsync("/api/ai/generate-quiz", new { topic = "SQL", questionCount = 3 });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Quiz_ValidRequest_ReturnsQuestions()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/ai/generate-quiz", new { topic = "SQL alapok", questionCount = 4 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var quiz = await response.ReadAsync<QuizResponse>();
        Assert.Equal(4, quiz.Questions.Count);
        Assert.Equal("SQL alapok", _factory.FakeAi.LastTopic);
    }

    [Theory]
    [InlineData("", 3)]
    [InlineData("   ", 3)]
    [InlineData("SQL", 0)]
    [InlineData("SQL", 11)]
    public async Task Quiz_InvalidRequest_ReturnsBadRequest(string topic, int count)
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/ai/generate-quiz", new { topic, questionCount = count });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Quiz_NullTopic_ReturnsHungarianMessage()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var json = new StringContent("{\"topic\":null,\"questionCount\":3}", Encoding.UTF8, "application/json");

        var response = await client.PostAsync("/api/ai/generate-quiz", json);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("A téma megadása kötelező!", await response.MessageAsync());
    }

    [Fact]
    public async Task Quiz_AiServiceError_ReturnsItsStatusAndMessage()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        _factory.FakeAi.ThrowOnNextCall = new AiServiceException("Az AI szolgáltatás nincs beállítva.", 503);

        var response = await client.PostAsJsonAsync("/api/ai/generate-quiz", new { topic = "SQL", questionCount = 3 });

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("Az AI szolgáltatás nincs beállítva.", await response.MessageAsync());
    }

    [Fact]
    public async Task Quiz_UnexpectedError_ReturnsGeneric500WithoutInternalDetails()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        _factory.FakeAi.ThrowOnNextCall = new InvalidOperationException("BELSŐ TITKOS RÉSZLET");

        var response = await client.PostAsJsonAsync("/api/ai/generate-quiz", new { topic = "SQL", questionCount = 3 });

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.DoesNotContain("BELSŐ TITKOS RÉSZLET", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task QuizFromFile_TextFile_ExtractsTextAndReturnsQuiz()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/ai/generate-quiz-from-file", FileForm("jegyzet.txt", "Az SQL egy lekérdezőnyelv.", 2));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, (await response.ReadAsync<QuizResponse>()).Questions.Count);
        Assert.Contains("lekérdezőnyelv", _factory.FakeAi.LastDocumentText);
    }

    [Fact]
    public async Task QuizFromFile_UnsupportedExtension_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/ai/generate-quiz-from-file", FileForm("kep.png", "nem szöveg"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Nem támogatott fájlformátum", await response.MessageAsync());
    }

    [Fact]
    public async Task QuizFromFile_EmptyText_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsync("/api/ai/generate-quiz-from-file", FileForm("ures.txt", "   \n  "));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task QuizFromFile_NoFile_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var form = new MultipartFormDataContent { { new StringContent("3"), "questionCount" } };

        var response = await client.PostAsync("/api/ai/generate-quiz-from-file", form);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task StudyPlan_UsesCurrentUsersId()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);
        var me = await (await client.GetAsync("/api/auth/me")).ReadAsync<System.Text.Json.JsonElement>();

        var response = await client.PostAsJsonAsync("/api/ai/generate-study-plan", new { maxDays = 7 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var plan = await response.ReadAsync<StudyPlanResponse>();
        Assert.Single(plan.Plan);
        Assert.Equal(me.GetProperty("id").GetInt32(), _factory.FakeAi.LastStudyPlanUserId);
    }

    [Fact]
    public async Task StudyPlan_TooLongFocusNote_ReturnsBadRequest()
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/ai/generate-study-plan", new { focusNote = new string('x', 501), maxDays = 7 });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("500 karakter", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(31)]
    public async Task StudyPlan_InvalidDays_ReturnsBadRequest(int days)
    {
        var client = _factory.CreateBrowserClient();
        await TestHelpers.RegisterAndLoginAsync(client);

        var response = await client.PostAsJsonAsync("/api/ai/generate-study-plan", new { maxDays = days });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
