// TODO: Implement Borrowing model
namespace UniVerse.Api.Models.Library;

public class Borrowing
{
    public int Id { get; set; }
    public int BookId { get; set; }
    public int StudentId { get; set; }
    public DateTime BorrowDate { get; set; } = DateTime.UtcNow;
    public DateTime DueDate { get; set; }
    public DateTime? ReturnDate { get; set; }
    public string Status { get; set; } = "borrowed"; // borrowed, returned, overdue
    public decimal? FineAmount { get; set; }
    public int IssuedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
