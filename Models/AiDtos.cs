namespace TanuloPortal.Models;

public class QuizRequest
{
    public string? Topic { get; set; } = string.Empty;
    public int QuestionCount { get; set; } = 5;
}

public class QuizQuestionDto
{
    public string Question { get; set; } = string.Empty;
    public List<string> Options { get; set; } = new();
    public int CorrectAnswerIndex { get; set; }

    /// <summary>Rövid magyarázat a helyes válaszhoz (opcionális).</summary>
    public string? Explanation { get; set; }
}

public class QuizResponse
{
    public List<QuizQuestionDto> Questions { get; set; } = new();
}
