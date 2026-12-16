using System.IO.Compression;
using System.Net;
using System.Text;
using System.Xml.Linq;
using Balneabilidade.Application;

internal static class BulletinFiles
{
    public static IResult Export(Bulletin bulletin, string format, PublicationDocument? archived = null)
    {
        var name = $"{bulletin.Code}-v{bulletin.Revision}";
        return format switch
        {
            "html" => Results.File(Encoding.UTF8.GetBytes(Html(bulletin)), "text/html; charset=utf-8", name + ".html"),
            "pdf" => Results.File(archived?.Content ?? Pdf(bulletin), "application/pdf", name + ".pdf",
                entityTag: archived is null ? null : new Microsoft.Net.Http.Headers.EntityTagHeaderValue($"\"{archived.Sha256}\"")),
            "xlsx" => Results.File(Excel(bulletin),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name + ".xlsx"),
            _ => Results.NotFound()
        };
    }

    private static IEnumerable<string[]> Rows(Bulletin bulletin)
    {
        yield return ["Ponto", "Praia", "Município", "Classificação", "Categoria", "Motivo"];
        foreach (var row in bulletin.Points)
            yield return [row.Point.Code, row.Point.Beach + (row.SourceMark is null ? "" : " " + row.SourceMark), row.Point.Municipality, row.Classification.Status switch
            {
                "PROPRIA" => "Própria", "IMPROPRIA" => "Imprópria", _ => "Sem classificação"
            }, row.Classification.Category ?? "", row.Classification.Reason];
    }

    private static string Title(Bulletin b) => $"Boletim {b.Code} - versão {b.Revision}";
    private static string Period(Bulletin b)
    {
        var own = b.OwnPeriod ?? new(b.End.AddDays(-34), b.End);
        return $"Período próprio de {own.Start:dd/MM/yyyy} a {own.End:dd/MM/yyyy}";
    }

    private static IEnumerable<string> Header(Bulletin b)
    {
        yield return Title(b);
        yield return "CETESB · " + (Communications.Kinds.FirstOrDefault(k => k.Code == b.Type)?.Name ?? b.Type);
        if (b.PublishedAt is { } date) yield return $"Publicado em {date.ToOffset(TimeSpan.FromHours(-3)):dd/MM/yyyy HH:mm}";
        yield return Period(b);
        if (b.PartnerPeriod is { } partner) yield return $"Período conveniado de {partner.Start:dd/MM/yyyy} a {partner.End:dd/MM/yyyy}";
        if (b.IntensivePeriod is { } intensive) yield return $"Período intensificado de {intensive.Start:dd/MM/yyyy} a {intensive.End:dd/MM/yyyy}";
        if (b.Points.Any(p => p.SourceMark is not null)) yield return "* Convênio · ** Monitoramento intensificado";
    }

    private static string Html(Bulletin b)
    {
        var rows = Rows(b).Select((row, index) =>
        {
            var tag = index == 0 ? "th" : "td";
            return "<tr>" + string.Concat(row.Select(value => $"<{tag}>{WebUtility.HtmlEncode(value)}</{tag}>")) + "</tr>";
        });
        var header = string.Concat(Header(b).Skip(1).Select(line => "<p>" + WebUtility.HtmlEncode(line) + "</p>"));
        return $"<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><title>{Title(b)}</title>" +
            $"<h1>{Title(b)}</h1>{header}<table border=\"1\">" + string.Concat(rows) + "</table></html>";
    }

    private static byte[] Excel(Bulletin b)
    {
        using var buffer = new MemoryStream();
        using (var archive = new ZipArchive(buffer, ZipArchiveMode.Create, true))
        {
            void Add(string path, string content)
            {
                using var writer = new StreamWriter(archive.CreateEntry(path).Open());
                writer.Write(content);
            }
            Add("[Content_Types].xml", """
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                  <Default Extension="xml" ContentType="application/xml"/>
                  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                </Types>
                """);
            Add("_rels/.rels", """
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
                </Relationships>
                """);
            Add("xl/workbook.xml", """
                <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                    xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
                  <sheets><sheet name="Balneabilidade" sheetId="1" r:id="rId1"/></sheets>
                </workbook>
                """);
            Add("xl/_rels/workbook.xml.rels", """
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
                </Relationships>
                """);
            XNamespace ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
            var data = Header(b).Select(line => new[] { line }).Concat(Rows(b));
            XElement Cell(string value) => new(ns + "c", new XAttribute("t", "inlineStr"),
                new XElement(ns + "is", new XElement(ns + "t", value)));
            var worksheet = new XElement(ns + "worksheet", new XElement(ns + "sheetData",
                data.Select(row => new XElement(ns + "row", row.Select(Cell)))));
            Add("xl/worksheets/sheet1.xml", worksheet.ToString(SaveOptions.DisableFormatting));
        }
        return buffer.ToArray();
    }

    internal static byte[] Pdf(Bulletin b)
    {
        // Use the standard PDF Helvetica font and a byte string so byte offsets do not depend on UTF-8.
        var lines = Rows(b).Skip(1).SelectMany(row =>
            Wrap($"{row[0]}  {row[1]}  |  {row[2]}  |  {row[3]}  {row[4]}", 80)
                .Concat(Wrap(row[5], 80)).Append(""));
        return Pdf(Header(b), lines);
    }

    internal static byte[] Pdf(IEnumerable<string> header, IEnumerable<string> lines)
    {
        var heading = header.ToArray();
        var rows = lines.SelectMany(line => Wrap(line, 80)).DefaultIfEmpty("Sem registros.").Chunk(41).ToArray();
        var objects = new List<string>
        {
            "<< /Type /Catalog /Pages 2 0 R >>",
            $"<< /Type /Pages /Count {rows.Length} /Kids [{string.Join(" ", rows.Select((_, i) => $"{4 + i * 2} 0 R"))}] >>",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
        };
        for (var i = 0; i < rows.Length; i++)
        {
            var page = heading.Concat([$"Página {i + 1} de {rows.Length}", ""]).Concat(rows[i]);
            var content = "BT /F1 11 Tf 15 TL 40 794 Td\n" + string.Concat(page.Select(line =>
                $"<{Convert.ToHexString(Encoding.Latin1.GetBytes(line))}> Tj T*\n")) + "ET\n";
            objects.Add($"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents {5 + i * 2} 0 R >>");
            objects.Add($"<< /Length {content.Length} >>\nstream\n{content}endstream");
        }
        using var bytes = new MemoryStream();
        void Write(string value) => bytes.Write(Encoding.ASCII.GetBytes(value));
        Write("%PDF-1.4\n");
        var offsets = new List<long>();
        for (var i = 0; i < objects.Count; i++)
        {
            offsets.Add(bytes.Position);
            Write($"{i + 1} 0 obj\n{objects[i]}\nendobj\n");
        }
        var xref = bytes.Position;
        Write($"xref\n0 {objects.Count + 1}\n0000000000 65535 f \n");
        foreach (var position in offsets) Write($"{position:0000000000} 00000 n \n");
        Write($"trailer\n<< /Size {objects.Count + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n");
        return bytes.ToArray();
    }

    private static IEnumerable<string> Wrap(string text, int width)
    {
        while (text.Length > width)
        {
            var split = text.LastIndexOf(' ', width);
            if (split < 1) split = width;
            yield return text[..split];
            text = text[split..].TrimStart();
        }
        yield return text;
    }
}

internal sealed class PublicationPdfRenderer : IPublicationDocumentRenderer
{
    public byte[] Render(Bulletin bulletin) => BulletinFiles.Pdf(bulletin);
}
