using System.Text;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using Microsoft.AspNetCore.Http;
using TanuloPortal.Services;

namespace TanuloPortal.Tests;

/// <summary>Szövegkinyerés a feltöltött tananyagból.</summary>
public class DocumentTextExtractorTests
{
    private static IFormFile CreateFormFile(string fileName, byte[] content)
    {
        var stream = new MemoryStream(content);
        return new FormFile(stream, 0, content.Length, "file", fileName);
    }

    [Theory]
    [InlineData("jegyzet.txt")]
    [InlineData("jegyzet.md")]
    [InlineData("JEGYZET.TXT")]
    public async Task Txt_And_Md_AreReadAsUtf8(string fileName)
    {
        var file = CreateFormFile(fileName, Encoding.UTF8.GetBytes("Árvíztűrő tükörfúrógép"));

        var text = await DocumentTextExtractor.ExtractTextAsync(file);

        Assert.Equal("Árvíztűrő tükörfúrógép", text);
    }

    [Fact]
    public async Task Docx_ParagraphsAreSeparated()
    {
        using var memory = new MemoryStream();
        using (var doc = WordprocessingDocument.Create(memory, WordprocessingDocumentType.Document))
        {
            var main = doc.AddMainDocumentPart();
            main.Document = new Document(new Body(
                new Paragraph(new Run(new Text("Első bekezdés."))),
                new Paragraph(new Run(new Text("Második bekezdés.")))));
        }

        var text = await DocumentTextExtractor.ExtractTextAsync(CreateFormFile("anyag.docx", memory.ToArray()));

        Assert.Contains("Első bekezdés.", text);
        Assert.Contains("Második bekezdés.", text);
        Assert.DoesNotContain("bekezdés.Második", text); // BUG-13: korábban egybefolytak a bekezdések
    }

    [Theory]
    [InlineData("kep.png")]
    [InlineData("program.exe")]
    [InlineData("nincs_kiterjesztes")]
    public async Task UnsupportedExtension_Throws(string fileName)
    {
        var file = CreateFormFile(fileName, new byte[] { 1, 2, 3 });

        await Assert.ThrowsAsync<NotSupportedException>(() => DocumentTextExtractor.ExtractTextAsync(file));
    }
}
