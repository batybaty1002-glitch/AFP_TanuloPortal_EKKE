using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TanuloPortal.Extensions;
using TanuloPortal.Models;
using TanuloPortal.Services;

namespace TanuloPortal.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AiController : ControllerBase
{
    private const long MaxFileBytes = 10 * 1024 * 1024; // 10 MB

    private readonly IAiService _aiService;
    private readonly ILogger<AiController> _logger;

    public AiController(IAiService aiService, ILogger<AiController> logger)
    {
        _aiService = aiService;
        _logger = logger;
    }

    [HttpPost("generate-quiz")]
    public async Task<ActionResult<QuizResponse>> GenerateQuiz([FromBody] QuizRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Topic))
        {
            return BadRequest(new { message = "A téma megadása kötelező!" });
        }

        if (request.Topic.Trim().Length > 200)
        {
            return BadRequest(new { message = "A téma legfeljebb 200 karakter lehet." });
        }

        if (request.QuestionCount < 1 || request.QuestionCount > 10)
        {
            return BadRequest(new { message = "A kérdések száma 1 és 10 között lehet." });
        }

        return await RunAsync(() => _aiService.GenerateQuizAsync(request), "AI kvíz generálása");
    }

    [HttpPost("generate-quiz-from-file")]
    [RequestSizeLimit(MaxFileBytes + 1024 * 1024)]
    public async Task<ActionResult<QuizResponse>> GenerateQuizFromFile(IFormFile? file, [FromForm] int questionCount = 5)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Nem töltöttél fel fájlt, vagy a fájl üres." });
        }

        if (file.Length > MaxFileBytes)
        {
            return BadRequest(new { message = "A fájl legfeljebb 10 MB lehet." });
        }

        if (questionCount < 1 || questionCount > 10)
        {
            return BadRequest(new { message = "A kérdések száma 1 és 10 között lehet." });
        }

        string extractedText;
        try
        {
            extractedText = await DocumentTextExtractor.ExtractTextAsync(file);
        }
        catch (NotSupportedException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Nem sikerült szöveget kinyerni a(z) {File} fájlból.", file.FileName);
            return BadRequest(new { message = "A fájlt nem sikerült beolvasni. Lehet, hogy sérült vagy jelszóval védett." });
        }

        if (string.IsNullOrWhiteSpace(extractedText))
        {
            return BadRequest(new { message = "Nem sikerült olvasható szöveget kinyerni a fájlból (pl. szkennelt, kép alapú PDF)." });
        }

        return await RunAsync(() => _aiService.GenerateQuizFromTextAsync(extractedText, questionCount), "fájl alapú kvíz generálása");
    }

    [HttpPost("generate-study-plan")]
    public async Task<ActionResult<StudyPlanResponse>> GenerateStudyPlan([FromBody] StudyPlanRequest? request)
    {
        request ??= new StudyPlanRequest();

        if (request.MaxDays < 1 || request.MaxDays > 30)
        {
            return BadRequest(new { message = "A napok száma 1 és 30 között lehet." });
        }

        var userId = User.GetUserId();
        return await RunAsync(() => _aiService.GenerateStudyPlanAsync(userId, request), "tanulási terv generálása");
    }

    /// <summary>Egységes hibakezelés: az AiServiceException üzenete a felhasználónak szól, minden más naplózva, általános üzenettel.</summary>
    private async Task<ActionResult<T>> RunAsync<T>(Func<Task<T>> action, string operation)
    {
        try
        {
            return Ok(await action());
        }
        catch (AiServiceException ex)
        {
            return StatusCode(ex.StatusCode, new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Váratlan hiba: {Operation}", operation);
            return StatusCode(StatusCodes.Status500InternalServerError,
                new { message = $"Váratlan hiba történt ({operation}). Próbáld újra!" });
        }
    }
}
