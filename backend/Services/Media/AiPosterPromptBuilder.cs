using System.Text;

namespace UniVerse.Api.Services.Media;

public class AiPosterPromptBuilder : IAiPosterPromptBuilder
{
    public string BuildPrompt(PosterTemplateMetadata? template, string description, string style)
    {
        var sb = new StringBuilder();

        sb.AppendLine("You are a design-to-JSON engine for a university media dashboard.");
        sb.AppendLine("Return ONLY valid JSON. Do not include markdown, code fences, or explanations.");
        sb.AppendLine();
        sb.AppendLine("Output schema:");
        sb.AppendLine("{");
        sb.AppendLine("  \"template\": \"string\",");
        sb.AppendLine("  \"style\": \"string\",");
        sb.AppendLine("  \"colors\": [\"#hex\", \"#hex\"],");
        sb.AppendLine("  \"elements\": [");
        sb.AppendLine("    {");
        sb.AppendLine("      \"id\": \"string\",");
        sb.AppendLine("      \"type\": \"text | image | shape\",");
        sb.AppendLine("      \"x\": 0,");
        sb.AppendLine("      \"y\": 0,");
        sb.AppendLine("      \"width\": 0,");
        sb.AppendLine("      \"height\": 0,");
        sb.AppendLine("      \"properties\": {");
        sb.AppendLine("        \"content\": \"string\",");
        sb.AppendLine("        \"fontSize\": 0,");
        sb.AppendLine("        \"color\": \"#hex\"");
        sb.AppendLine("      }");
        sb.AppendLine("    }");
        sb.AppendLine("  ]");
        sb.AppendLine("}");
        sb.AppendLine();
        sb.AppendLine("Hard rules:");
        sb.AppendLine("- Output must be parseable JSON.");
        sb.AppendLine("- Use absolute numeric values for x, y, width, height.");
        sb.AppendLine("- Keep elements within a 1200x1600 poster canvas.");
        sb.AppendLine("- Include at least 3 elements and at least 1 text element.");
        sb.AppendLine("- Use valid hex colors.");
        sb.AppendLine();

        if (template != null)
        {
            sb.AppendLine("Template metadata:");
            sb.AppendLine($"- name: {template.Name}");
            sb.AppendLine($"- layoutType: {template.LayoutType}");
            sb.AppendLine($"- defaultTextFields: {string.Join(", ", template.DefaultTextFields)}");
            sb.AppendLine($"- colorPalette: {string.Join(", ", template.ColorPalette)}");
            sb.AppendLine();
        }

        sb.AppendLine($"Style: {style}");
        sb.AppendLine($"User description: {description}");

        return sb.ToString();
    }
}
