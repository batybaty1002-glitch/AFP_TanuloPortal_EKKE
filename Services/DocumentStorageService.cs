using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace TanuloPortal.Services
{
    public class DocumentStorageService : IDocumentStorageService
    {
        private const long MaxFileSizeBytes = 20 * 1024 * 1024; // 20 MB

        private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ".pdf", ".txt", ".md", ".docx", ".png", ".jpg", ".jpeg"
        };

        private readonly string _uploadRootPath;

        public DocumentStorageService(IWebHostEnvironment environment)
        {
            var basePath = string.IsNullOrWhiteSpace(environment.ContentRootPath)
                ? AppContext.BaseDirectory
                : environment.ContentRootPath;

            _uploadRootPath = Path.Combine(basePath, "App_Data", "uploads");
            Directory.CreateDirectory(_uploadRootPath);
        }

        public async Task<SavedFileResult> SaveFileAsync(IFormFile file, CancellationToken cancellationToken = default)
        {
            if (file == null || file.Length == 0)
                throw new ArgumentException("A feltöltött fájl üres vagy hiányzik.");

            if (file.Length > MaxFileSizeBytes)
                throw new ArgumentException("A fájl mérete nem haladhatja meg a 20 MB-ot.");

            var originalFileName = Path.GetFileName(file.FileName);
            var extension = Path.GetExtension(originalFileName);

            if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
                throw new ArgumentException($"Nem támogatott fájltípus ({extension}). Engedélyezett: {string.Join(", ", AllowedExtensions)}");

            Directory.CreateDirectory(_uploadRootPath);

            var storedFileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
            var fullPath = Path.Combine(_uploadRootPath, storedFileName);

            await using var stream = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None);
            await file.CopyToAsync(stream, cancellationToken);

            var contentType = string.IsNullOrWhiteSpace(file.ContentType)
                ? "application/octet-stream"
                : file.ContentType;

            return new SavedFileResult(originalFileName, storedFileName, contentType, file.Length);
        }

        public Task<(Stream Stream, string ContentType, string DownloadName)?> OpenFileAsync(
            string storedFileName,
            string originalFileName,
            string? contentType)
        {
            if (string.IsNullOrWhiteSpace(storedFileName))
                return Task.FromResult<(Stream, string, string)?>(null);

            var safeStoredName = Path.GetFileName(storedFileName);
            var fullPath = Path.GetFullPath(Path.Combine(_uploadRootPath, safeStoredName));
            var rootFullPath = Path.GetFullPath(_uploadRootPath);

            if (!fullPath.StartsWith(rootFullPath, StringComparison.OrdinalIgnoreCase) || !File.Exists(fullPath))
                return Task.FromResult<(Stream, string, string)?>(null);

            Stream stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.Read);
            var resolvedContentType = string.IsNullOrWhiteSpace(contentType)
                ? "application/octet-stream"
                : contentType;
            var downloadName = string.IsNullOrWhiteSpace(originalFileName) ? safeStoredName : originalFileName;

            return Task.FromResult<(Stream, string, string)?>((stream, resolvedContentType, downloadName));
        }

        public Task DeleteFileAsync(string? storedFileName)
        {
            if (string.IsNullOrWhiteSpace(storedFileName))
                return Task.CompletedTask;

            var safeStoredName = Path.GetFileName(storedFileName);
            var fullPath = Path.GetFullPath(Path.Combine(_uploadRootPath, safeStoredName));
            var rootFullPath = Path.GetFullPath(_uploadRootPath);

            if (fullPath.StartsWith(rootFullPath, StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
            {
                File.Delete(fullPath);
            }

            return Task.CompletedTask;
        }
    }
}