using System.Text;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using A = DocumentFormat.OpenXml.Drawing;
using P = DocumentFormat.OpenXml.Presentation;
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
        Assert.DoesNotContain("bekezdés.Második", text); // BUG-20: korábban egybefolytak a bekezdések
    }

    [Fact]
    public async Task Pdf_TextIsExtracted()
    {
        var builder = new UglyToad.PdfPig.Writer.PdfDocumentBuilder();
        var font = builder.AddStandard14Font(UglyToad.PdfPig.Fonts.Standard14Fonts.Standard14Font.Helvetica);
        var page = builder.AddPage(UglyToad.PdfPig.Content.PageSize.A4);
        page.AddText("Az SQL egy lekerdezo nyelv.", 12, new UglyToad.PdfPig.Core.PdfPoint(25, 700), font);
        var pdfBytes = builder.Build();

        var text = await DocumentTextExtractor.ExtractTextAsync(CreateFormFile("jegyzet.pdf", pdfBytes));

        Assert.Contains("SQL", text);
        Assert.Contains("lekerdezo", text);
    }

    [Fact]
    public async Task Pptx_TextOfEverySlideIsExtracted()
    {
        using var memory = new MemoryStream();
        using (var presentation = PresentationDocument.Create(memory, PresentationDocumentType.Presentation))
        {
            var presentationPart = presentation.AddPresentationPart();
            var slideIds = new P.SlideIdList();
            var texts = new[] { "Első dia: SQL alapok", "Második dia: JOIN műveletek" };
            for (var i = 0; i < texts.Length; i++)
            {
                var relId = $"rId{i + 10}";
                var slidePart = presentationPart.AddNewPart<SlidePart>(relId);
                slidePart.Slide = new P.Slide(new P.CommonSlideData(new P.ShapeTree(
                    new P.Shape(new P.TextBody(new A.BodyProperties(), new A.ListStyle(),
                        new A.Paragraph(new A.Run(new A.Text(texts[i]))))))));
                slideIds.Append(new P.SlideId { Id = (uint)(256 + i), RelationshipId = relId });
            }
            presentationPart.Presentation = new P.Presentation(slideIds);
        }

        var text = await DocumentTextExtractor.ExtractTextAsync(CreateFormFile("eloadas.pptx", memory.ToArray()));

        Assert.Contains("Első dia: SQL alapok", text);
        Assert.Contains("Második dia: JOIN műveletek", text);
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
