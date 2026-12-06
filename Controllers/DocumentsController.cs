using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TanuloPortal.Data;
using TanuloPortal.Extensions;
using TanuloPortal.Models;
using TanuloPortal.Services;

namespace TanuloPortal.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class DocumentsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IDocumentStorageService _storageService;

        public DocumentsController(AppDbContext context, IDocumentStorageService storageService)
        {
            _context = context;
            _storageService = storageService;
        }

        public class UploadDocumentRequest
        {
            public string Title { get; set; } = string.Empty;
            public string? SubjectName { get; set; }
            public string? NoteContent { get; set; }
            public IFormFile? File { get; set; }
        }

        public class UpdateDocumentRequest
        {
            public int Id { get; set; }
            public string Title { get; set; } = string.Empty;
            public string? SubjectName { get; set; }
            public string? NoteContent { get; set; }
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<StudyDocument>>> GetDocuments(
            [FromQuery] string? subject = null,
            [FromQuery] string? search = null)
        {
            var userId = User.GetUserId();
            var query = _context.StudyDocuments
                .AsNoTracking()
                .Where(d => d.UserId == userId);

            if (!string.IsNullOrWhiteSpace(subject))
            {
                query = query.Where(d => d.SubjectName != null &&
                                         d.SubjectName.ToLower().Contains(subject.Trim().ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(d =>
                    d.Title.ToLower().Contains(term) ||
                    (d.NoteContent != null && d.NoteContent.ToLower().Contains(term)) ||
                    (d.FileName != null && d.FileName.ToLower().Contains(term)) ||
                    (d.SubjectName != null && d.SubjectName.ToLower().Contains(term)));
            }

            return await query
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<StudyDocument>> GetDocument(int id)
        {
            var document = await FindOwnDocumentAsync(id);
            if (document == null)
            {
                return NotFound(new { message = "A dokumentum nem található." });
            }

            return document;
        }

        [HttpGet("{id}/download")]
        public async Task<IActionResult> DownloadDocument(int id)
        {
            var document = await FindOwnDocumentAsync(id);
            if (document == null)
            {
                return NotFound(new { message = "A dokumentum nem található." });
            }

            if (string.IsNullOrWhiteSpace(document.StoredFileName))
            {
                return BadRequest(new { message = "Ehhez a jegyzethez nincs csatolt fájl." });
            }

            var fileResult = await _storageService.OpenFileAsync(
                document.StoredFileName,
                document.FileName ?? document.StoredFileName,
                document.ContentType);

            if (fileResult == null)
            {
                return NotFound(new { message = "A csatolt fájl nem található a tárhelyen." });
            }

            return File(fileResult.Value.Stream, fileResult.Value.ContentType, fileResult.Value.DownloadName);
        }

        [HttpPost]
        public async Task<ActionResult<StudyDocument>> PostDocument(StudyDocument document)
        {
            if (string.IsNullOrWhiteSpace(document.Title))
            {
                return BadRequest(new { message = "A cím megadása kötelező." });
            }

            document.Id = 0;
            document.UserId = User.GetUserId();
            document.User = null;
            document.Title = document.Title.Trim();
            document.SubjectName = string.IsNullOrWhiteSpace(document.SubjectName) ? null : document.SubjectName.Trim();
            document.CreatedAt = DateTime.UtcNow;

            _context.StudyDocuments.Add(document);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetDocument), new { id = document.Id }, document);
        }

        [HttpPost("upload")]
        [Consumes("multipart/form-data")]
        public async Task<ActionResult<StudyDocument>> UploadDocument([FromForm] UploadDocumentRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Title))
            {
                return BadRequest(new { message = "A cím megadása kötelező." });
            }

            if (request.File == null && string.IsNullOrWhiteSpace(request.NoteContent))
            {
                return BadRequest(new { message = "Adj meg jegyzetszöveget vagy tölts fel egy fájlt." });
            }

            var document = new StudyDocument
            {
                Title = request.Title.Trim(),
                SubjectName = string.IsNullOrWhiteSpace(request.SubjectName) ? null : request.SubjectName.Trim(),
                NoteContent = request.NoteContent,
                UserId = User.GetUserId(),
                CreatedAt = DateTime.UtcNow
            };

            if (request.File != null)
            {
                try
                {
                    var saved = await _storageService.SaveFileAsync(request.File);
                    document.FileName = saved.FileName;
                    document.StoredFileName = saved.StoredFileName;
                    document.ContentType = saved.ContentType;
                    document.FileSize = saved.FileSize;
                }
                catch (ArgumentException ex)
                {
                    return BadRequest(new { message = ex.Message });
                }
            }

            _context.StudyDocuments.Add(document);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetDocument), new { id = document.Id }, document);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> PutDocument(int id, UpdateDocumentRequest request)
        {
            if (id != request.Id)
            {
                return BadRequest();
            }

            if (string.IsNullOrWhiteSpace(request.Title))
            {
                return BadRequest(new { message = "A cím megadása kötelező." });
            }

            var existing = await FindOwnDocumentAsync(id);
            if (existing == null)
            {
                return NotFound(new { message = "A dokumentum nem található." });
            }

            existing.Title = request.Title.Trim();
            existing.SubjectName = string.IsNullOrWhiteSpace(request.SubjectName) ? null : request.SubjectName.Trim();
            existing.NoteContent = request.NoteContent;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDocument(int id)
        {
            var document = await FindOwnDocumentAsync(id);
            if (document == null)
            {
                return NotFound(new { message = "A dokumentum nem található." });
            }

            await _storageService.DeleteFileAsync(document.StoredFileName);

            _context.StudyDocuments.Remove(document);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        /// <summary>Csak a bejelentkezett felhasználó saját dokumentumát adja vissza, másét nem.</summary>
        private Task<StudyDocument?> FindOwnDocumentAsync(int id)
        {
            var userId = User.GetUserId();
            return _context.StudyDocuments.FirstOrDefaultAsync(d => d.Id == id && d.UserId == userId);
        }
    }
}