namespace UniVerse.Api.DTOs.SportsCity
{
    public class PlayerDTO
    {
        public int Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Role { get; set; } = null!; // Captain, Member
        public int TeamId { get; set; }
        public int Points { get; set; } = 0;
        public bool IsApproved { get; set; }
        public DateTime? ApprovedAt { get; set; }
    }
}
