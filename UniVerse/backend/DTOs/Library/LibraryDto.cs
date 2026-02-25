// TODO: Implement LibraryDto
namespace UniVerse.Api.DTOs.Library;

public class BookDto
{
    public int Id { get; set; }
    public string ISBN { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public string? Publisher { get; set; }
    public int? PublicationYear { get; set; }
    public string? Category { get; set; }
    public int TotalCopies { get; set; }
    public int AvailableCopies { get; set; }
    public string? Location { get; set; }
}

public class CreateBookDto
{
    public string ISBN { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public string? Publisher { get; set; }
    public int? PublicationYear { get; set; }
    public string? Category { get; set; }
    public int TotalCopies { get; set; } = 1;
    public string? Location { get; set; }
}

public class BorrowingDto
{
    public int Id { get; set; }
    public int BookId { get; set; }
    public string? BookTitle { get; set; }
    public int StudentId { get; set; }
    public string? StudentName { get; set; }
    public DateTime BorrowDate { get; set; }
    public DateTime DueDate { get; set; }
    public DateTime? ReturnDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal? FineAmount { get; set; }
}

public class BorrowBookDto
{
    public int BookId { get; set; }
    public int StudentId { get; set; }
    public int DaysToReturn { get; set; } = 14;
}
