// TODO: Implement Fee model
namespace UniVerse.Api.Models.Finance;

public class Fee
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int SemesterId { get; set; }
    public string FeeType { get; set; } = string.Empty; // tuition, library, lab, exam
    public decimal Amount { get; set; }
    public decimal PaidAmount { get; set; } = 0;
    public DateTime DueDate { get; set; }
    public string Status { get; set; } = "pending"; // pending, partial, paid, overdue
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
