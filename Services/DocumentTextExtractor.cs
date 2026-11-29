using System.Text;
using DocumentFormat.OpenXml.Packaging;
using UglyToad.PdfPig;

namespace TanuloPortal.Services;

/// <summary>Szöveg kinyerése feltöltött tananyagból (PDF, PPTX, DOCX, TXT, MD).</summary>
public static class DocumentTextExtractor
{
    public static readonly string[] SupportedExtensions = { ".pdf", ".pptx", ".docx", ".txt", ".md" };

    public static async Task<string> ExtractTextAsync(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!SupportedExtensions.Contains(extension))
        {
            throw new NotSupportedException(
                $"Nem támogatott fájlformátum: {(string.IsNullOrEmpty(extension) ? "(nincs kiterjesztés)" : extension)}. Támogatott: .pdf, .pptx, .docx, .txt, .md");
        }

        // Memóriába másoljuk, mert a PDF/OpenXML olvasóknak kereshető stream kell.
        using var memory = new MemoryStream();
        await file.CopyToAsync(memory);
        memory.Position = 0;

        return extension switch
        {
            ".txt" or ".md" => await ExtractFromTxtAsync(memory),
            ".pdf" => ExtractFromPdf(memory),
            ".pptx" => ExtractFromPptx(memory),
            ".docx" => ExtractFromDocx(memory),
            _ => string.Empty
        };
    }

    private static async Task<string> ExtractFromTxtAsync(Stream stream)
    {
        using var reader = new StreamReader(stream, Encoding.UTF8, detectEncodingFromByteOrderMarks: true);
        return await reader.ReadToEndAsync();
    }

    private static string ExtractFromPdf(Stream stream)
    {
        var sb = new StringBuilder();
        using var pdf = PdfDocument.Open(stream);
        foreach (var page in pdf.GetPages())
        {
            sb.AppendLine(page.Text);
        }
        return sb.ToString();
    }

    private static string ExtractFromPptx(Stream stream)
    {
        var sb = new StringBuilder();
        using var presentation = PresentationDocument.Open(stream, false);
        var presentationPart = presentation.PresentationPart;
        if (presentationPart?.Presentation?.SlideIdList == null) return string.Empty;

        foreach (DocumentFormat.OpenXml.Presentation.SlideId slideId in presentationPart.Presentation.SlideIdList)
        {
            if (slideId.RelationshipId?.Value is string relId &&
                presentationPart.GetPartById(relId) is SlidePart slidePart &&
                slidePart.Slide != null)
            {
                foreach (var text in slidePart.Slide.Descendants<DocumentFormat.OpenXml.Drawing.Text>())
                {
                    sb.Append(text.Text).Append(' ');
                }
                sb.AppendLine();
            }
        }
        return sb.ToString();
    }

    private static string ExtractFromDocx(Stream stream)
    {
        var sb = new StringBuilder();
        using var doc = WordprocessingDocument.Open(stream, false);
        var body = doc.MainDocumentPart?.Document?.Body;
        if (body == null) return string.Empty;

        // Bekezdésenként, hogy a szavak ne folyjanak össze.
        foreach (var paragraph in body.Descendants<DocumentFormat.OpenXml.Wordprocessing.Paragraph>())
        {
            sb.AppendLine(paragraph.InnerText);
        }
        return sb.ToString();
    }
}
