using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Media;

public class GeneratePosterRequest
{
    [Required]
    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Style { get; set; } = string.Empty;

    public int? TemplateId { get; set; }
}

public class SavePosterDesignRequest
{
    public int? DesignId { get; set; }

    [Required]
    public PosterDesignJson Design { get; set; } = new();

    [Required]
    [MaxLength(500)]
    public string Prompt { get; set; } = string.Empty;

    [MaxLength(120)]
    public string? Template { get; set; }

    [MaxLength(50)]
    public string? Style { get; set; }

    [MaxLength(1000)]
    public string? ImageUrl { get; set; }

    public string? ImageBase64 { get; set; }
}

public class PosterDesignResponse
{
    public int Id { get; set; }
    public string Prompt { get; set; } = string.Empty;
    public string Template { get; set; } = string.Empty;
    public string Style { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public PosterDesignJson Design { get; set; } = new();
}

public class PosterHistoryItemResponse
{
    public int Id { get; set; }
    public string Prompt { get; set; } = string.Empty;
    public string Template { get; set; } = string.Empty;
    public string Style { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class GeneratePosterResponse
{
    public string Prompt { get; set; } = string.Empty;
    public PosterDesignJson Design { get; set; } = new();
}

public class PosterDesignJson
{
    public string Template { get; set; } = string.Empty;
    public string Style { get; set; } = string.Empty;
    public List<string> Colors { get; set; } = new();
    public List<PosterDesignElement> Elements { get; set; } = new();
}

public class PosterDesignElement
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = "text";
    public decimal X { get; set; }
    public decimal Y { get; set; }
    public decimal Width { get; set; }
    public decimal Height { get; set; }
    public PosterElementProperties Properties { get; set; } = new();
}

public class PosterElementProperties
{
    public string? Content { get; set; }
    public int? FontSize { get; set; }
    public string? Color { get; set; }
    public string? ImageUrl { get; set; }
    public string? Shape { get; set; }
}
