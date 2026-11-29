using System.Text.Json;
using TanuloPortal.Models;

namespace TanuloPortal.Services;

/// <summary>
/// Az AI által visszaadott szöveg feldolgozása és ellenőrzése.
/// Külön osztály, hogy egységtesztekkel ellenőrizhető legyen.
/// </summary>
public static class AiResponseParser
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    /// <summary>Kiveszi a JSON objektumot a válaszból (pl. ha ```json blokkban érkezik).</summary>
    public static string ExtractJson(string? content)
    {
        if (string.IsNullOrWhiteSpace(content))
        {
            return "{}";
        }

        var start = content.IndexOf('{');
        var end = content.LastIndexOf('}');
        return start >= 0 && end > start ? content[start..(end + 1)] : "{}";
    }

    public static QuizResponse ParseQuiz(string? content, int maxQuestions)
    {
        QuizResponse? raw;
        try
        {
            raw = JsonSerializer.Deserialize<QuizResponse>(ExtractJson(content), JsonOptions);
        }
        catch (JsonException ex)
        {
            throw new AiServiceException("Az AI válasza nem értelmezhető. Próbáld újra!", StatusCodes.Status502BadGateway, ex);
        }

        var valid = new List<QuizQuestionDto>();
        foreach (var q in raw?.Questions ?? new List<QuizQuestionDto>())
        {
            var options = (q.Options ?? new List<string>())
                .Select(o => o?.Trim() ?? string.Empty)
                .ToList();

            if (string.IsNullOrWhiteSpace(q.Question)
                || options.Count < 2
                || options.Any(string.IsNullOrWhiteSpace)
                || q.CorrectAnswerIndex < 0
                || q.CorrectAnswerIndex >= options.Count)
            {
                continue; // hibás kérdést kihagyunk
            }

            valid.Add(new QuizQuestionDto
            {
                Question = q.Question.Trim(),
                Options = options,
                CorrectAnswerIndex = q.CorrectAnswerIndex,
                Explanation = string.IsNullOrWhiteSpace(q.Explanation) ? null : q.Explanation.Trim()
            });
        }

        if (valid.Count == 0)
        {
            throw new AiServiceException("Az AI nem adott vissza használható kérdéseket. Próbáld újra!");
        }

        return new QuizResponse { Questions = valid.Take(Math.Max(1, maxQuestions)).ToList() };
    }

    public static StudyPlanResponse ParseStudyPlan(string? content)
    {
        StudyPlanResponse? raw;
        try
        {
            raw = JsonSerializer.Deserialize<StudyPlanResponse>(ExtractJson(content), JsonOptions);
        }
        catch (JsonException ex)
        {
            throw new AiServiceException("Az AI válasza nem értelmezhető. Próbáld újra!", StatusCodes.Status502BadGateway, ex);
        }

        if (raw == null)
        {
            throw new AiServiceException("Az AI nem adott vissza tanulási tervet. Próbáld újra!");
        }

        var items = (raw.Plan ?? new List<StudyPlanItem>())
            .Where(i => !string.IsNullOrWhiteSpace(i.TaskTitle))
            .OrderBy(i => i.Order)
            .ToList();

        for (var i = 0; i < items.Count; i++)
        {
            items[i].Order = i + 1;
            items[i].EstimatedMinutes = Math.Clamp(items[i].EstimatedMinutes, 5, 600);
        }

        return new StudyPlanResponse
        {
            Summary = raw.Summary?.Trim() ?? string.Empty,
            Plan = items,
            Tips = (raw.Tips ?? new List<string>()).Where(t => !string.IsNullOrWhiteSpace(t)).ToList()
        };
    }
}
