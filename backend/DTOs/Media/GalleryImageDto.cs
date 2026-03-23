namespace UniVerse.Api.DTOs.Media;

public class GalleryImageDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ImageURL { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string[] Tags { get; set; } = [];
    public int UploadedBy { get; set; }
    public string UploaderName { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public bool IsApproved { get; set; }
    public long FileSize { get; set; }
    public ImageDimensionsDto Dimensions { get; set; } = new();
}

public class ImageDimensionsDto
{
    public int Width { get; set; }
    public int Height { get; set; }
}
