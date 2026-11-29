using TanuloPortal.Services;

namespace TanuloPortal.Tests;

/// <summary>Az AI válaszainak feldolgozása (egységtesztek, szerver nélkül).</summary>
public class AiResponseParserTests
{
    [Fact]
    public void ExtractJson_RemovesMarkdownFence()
    {
        var json = AiResponseParser.ExtractJson("```json\n{\"a\":1}\n```");
        Assert.Equal("{\"a\":1}", json);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("nincs benne json")]
    public void ExtractJson_InvalidInput_ReturnsEmptyObject(string? input)
    {
        Assert.Equal("{}", AiResponseParser.ExtractJson(input));
    }

    [Fact]
    public void ParseQuiz_ValidJson_ReturnsQuestions()
    {
        const string content = @"{""questions"":[{""question"":""Mi az SQL?"",""options"":[""A"",""B"",""C"",""D""],""correctAnswerIndex"":2,""explanation"":""Mert.""}]}";

        var quiz = AiResponseParser.ParseQuiz(content, 5);

        var q = Assert.Single(quiz.Questions);
        Assert.Equal("Mi az SQL?", q.Question);
        Assert.Equal(2, q.CorrectAnswerIndex);
        Assert.Equal("Mert.", q.Explanation);
    }

    [Fact]
    public void ParseQuiz_DropsInvalidQuestions()
    {
        const string content = @"{""questions"":[
            {""question"":""Jó kérdés?"",""options"":[""A"",""B""],""correctAnswerIndex"":1},
            {""question"":""Rossz index?"",""options"":[""A"",""B""],""correctAnswerIndex"":5},
            {""question"":""Negatív index?"",""options"":[""A"",""B""],""correctAnswerIndex"":-1},
            {""question"":"""",""options"":[""A"",""B""],""correctAnswerIndex"":0},
            {""question"":""Egy opció?"",""options"":[""A""],""correctAnswerIndex"":0},
            {""question"":""Üres opció?"",""options"":[""A"",""  ""],""correctAnswerIndex"":0}
        ]}";

        var quiz = AiResponseParser.ParseQuiz(content, 10);

        Assert.Equal("Jó kérdés?", Assert.Single(quiz.Questions).Question);
    }

    [Fact]
    public void ParseQuiz_LimitsToRequestedCount()
    {
        var questions = string.Join(",", Enumerable.Range(1, 8).Select(i => $@"{{""question"":""K{i}"",""options"":[""A"",""B""],""correctAnswerIndex"":0}}"));

        var quiz = AiResponseParser.ParseQuiz($@"{{""questions"":[{questions}]}}", 3);

        Assert.Equal(3, quiz.Questions.Count);
    }

    [Theory]
    [InlineData(@"{""questions"":[]}")]
    [InlineData("{}")]
    [InlineData("nem json")]
    [InlineData(@"{""questions"": ""rossz típus""}")]
    public void ParseQuiz_NoUsableQuestions_ThrowsAiServiceException(string content)
    {
        var ex = Assert.Throws<AiServiceException>(() => AiResponseParser.ParseQuiz(content, 5));
        Assert.Equal(502, ex.StatusCode);
    }

    [Fact]
    public void ParseStudyPlan_RenumbersAndClamps()
    {
        const string content = @"{
            ""summary"":"" Stratégia "",
            ""plan"":[
                {""order"":5,""taskTitle"":""B"",""estimatedMinutes"":2000},
                {""order"":2,""taskTitle"":""A"",""estimatedMinutes"":1},
                {""order"":3,""taskTitle"":"""",""estimatedMinutes"":30}
            ],
            ""tips"":[""Tipp"", """"]
        }";

        var plan = AiResponseParser.ParseStudyPlan(content);

        Assert.Equal("Stratégia", plan.Summary);
        Assert.Equal(new[] { "A", "B" }, plan.Plan.Select(p => p.TaskTitle));
        Assert.Equal(new[] { 1, 2 }, plan.Plan.Select(p => p.Order));
        Assert.Equal(5, plan.Plan[0].EstimatedMinutes);
        Assert.Equal(600, plan.Plan[1].EstimatedMinutes);
        Assert.Equal(new[] { "Tipp" }, plan.Tips);
    }

    [Fact]
    public void ParseStudyPlan_InvalidJson_ThrowsAiServiceException()
    {
        Assert.Throws<AiServiceException>(() => AiResponseParser.ParseStudyPlan("{ \"plan\": [ hibás }"));
    }
}
