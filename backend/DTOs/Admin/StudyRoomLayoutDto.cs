using System.ComponentModel.DataAnnotations;

namespace UniVerse.Api.DTOs.Admin;

public class StudyRoomFurnitureItemDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    [Required]
    public string Type { get; set; } = string.Empty;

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
    public List<StudyRoomFurnitureItemDto> Furniture { get; set; } = new();
    public int TableCount { get; set; }
    public int ChairCount { get; set; }
    public int PlugTableCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}