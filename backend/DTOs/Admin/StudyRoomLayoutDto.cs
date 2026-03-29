using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

public class StudyRoomFurnitureItemDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    [Required]
    public string Type { get; set; } = string.Empty;

    public int Length { get; set; }

    public int Width { get; set; }

    public int X { get; set; }
    public int Y { get; set; }
    public int Rotation { get; set; }
    public int TableNumber { get; set; }
    public bool HasPlug { get; set; }
    public string Label { get; set; } = string.Empty;
}

public class CreateStudyRoomLayoutDto
{
    [Required]
    [StringLength(120, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Range(200, 2000)]
    public int Width { get; set; }

    [Range(200, 1500)]
    public int Height { get; set; }

    [Required]
    [StringLength(40)]
    public string Shape { get; set; } = string.Empty;

    [Required]
    [StringLength(20)]
    public string Color { get; set; } = string.Empty;

    [Required]
    [StringLength(20)]
    public string EntranceSide { get; set; } = "bottom";

    [Range(0, 1439)]
    public int AvailableFromMinutes { get; set; } = 540;

    [Range(1, 1440)]
    public int AvailableToMinutes { get; set; } = 1020;

    public List<StudyRoomFurnitureItemDto> Furniture { get; set; } = new();
}

public class UpdateStudyRoomLayoutDto : CreateStudyRoomLayoutDto
{
}

public class StudyRoomLayoutDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Width { get; set; }
    public int Height { get; set; }
    public string Shape { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public string EntranceSide { get; set; } = "bottom";
    public int AvailableFromMinutes { get; set; }
    public int AvailableToMinutes { get; set; }
    public List<StudyRoomFurnitureItemDto> Furniture { get; set; } = new();
    public int TableCount { get; set; }
    public int ChairCount { get; set; }
    public int PlugTableCount { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class GenerateStudyRoomTemplatesDto
{
    [Range(1, 6)]
    public int TemplateCount { get; set; } = 5;

    [Range(0, 200)]
    public int? OneSide2ChairCount { get; set; }

    [Range(0, 200)]
    public int? DoubleSide2ChairCount { get; set; }

    [Range(0, 200)]
    public int? DoubleSide3ChairCount { get; set; }

    public bool UseSelectedInventory { get; set; }
}

public class StudyRoomTemplateDto
{
    public string TemplateId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal SpaceUsageRatio { get; set; }
    public List<StudyRoomFurnitureItemDto> Furniture { get; set; } = new();
}

public class StudyRoomTemplateResponseDto
{
    public bool UsedAi { get; set; }
    public string Message { get; set; } = string.Empty;
    public List<StudyRoomTemplateDto> Templates { get; set; } = new();
}