using UniVerse.Api.DTOs.Media;

namespace UniVerse.Api.Services.Media;

public interface IAiPosterPromptBuilder
{
    string BuildPrompt(PosterTemplateMetadata? template, string description, string style);
}

public class PosterTemplateMetadata
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string LayoutType { get; set; } = string.Empty;
    public List<string> DefaultTextFields { get; set; } = new();
    public List<string> ColorPalette { get; set; } = new();
}
