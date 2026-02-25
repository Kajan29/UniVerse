// TODO: Implement Payment model
namespace UniVerse.Api.Models.Finance;

public class Payment
{
    public int Id { get; set; }
    public int FeeId { get; set; }
    public int StudentId { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = string.Empty; // cash, card, online
    public string? TransactionId { get; set; }
    public string Status { get; set; } = "completed"; // pending, completed, failed
    public string? Remarks { get; set; }
    public int ReceivedById { get; set; }
    public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
