using Microsoft.AspNetCore.Http;

namespace TanuloPortal.Services
{
    public record SavedFileResult(
        string FileName,
        string StoredFileName,
        string ContentType,
        long FileSize
    );

    public interface IDocumentStorageService
    {
        Task<SavedFileResult> SaveFileAsync(IFormFile file, CancellationToken cancellationToken = default);
        Task<(Stream Stream, string ContentType, string DownloadName)?> OpenFileAsync(string storedFileName, string originalFileName, string? contentType);
        Task DeleteFileAsync(string? storedFileName);
    }
}