using TanuloPortal.Models;
using TanuloPortal.Services;

namespace TanuloPortal.Tests;

/// <summary>Hamis AI-szolgáltatás: rögzíti a hívásokat és előre megadott választ ad.</summary>
public class FakeAiService : IAiService
{
    public string? LastTopic { get; private set; }
    public string? LastDocumentText { get; private set; }
    public int? LastStudyPlanUserId { get; private set; }

    /// <summary>Ha be van állítva, minden hívás ezt a kivételt dobja.</summary>
    public Exception? ThrowOnNextCall { get; set; }

    public Task<QuizResponse> GenerateQuizAsync(QuizRequest request)
    {
        ThrowIfRequested();
        LastTopic = request.Topic;
        return Task.FromResult(CreateQuiz(request.QuestionCount));
    }

    public Task<QuizResponse> GenerateQuizFromTextAsync(string documentText, int questionCount)
    {
        ThrowIfRequested();
        LastDocumentText = documentText;
        return Task.FromResult(CreateQuiz(questionCount));
    }

    public Task<StudyPlanResponse> GenerateStudyPlanAsync(int userId, StudyPlanRequest request)
    {
        ThrowIfRequested();
        LastStudyPlanUserId = userId;
        return Task.FromResult(new StudyPlanResponse
        {
            Summary = "Teszt terv",
            Plan = { new StudyPlanItem { Order = 1, TaskTitle = "Teszt feladat", RecommendedDay = "Hétfő", EstimatedMinutes = 60 } },
            Tips = { "Teszt tipp" }
        });
    }

    private void ThrowIfRequested()
    {
        if (ThrowOnNextCall is { } ex)
        {
            ThrowOnNextCall = null;
            throw ex;
        }
    }

    private static QuizResponse CreateQuiz(int count) => new()
    {
        Questions = Enumerable.Range(1, count).Select(i => new QuizQuestionDto
        {
            Question = $"Kérdés {i}?",
            Options = new List<string> { "A", "B", "C", "D" },
            CorrectAnswerIndex = i % 4
        }).ToList()
    };
}
