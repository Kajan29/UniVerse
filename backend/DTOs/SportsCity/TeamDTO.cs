namespace UniVerse.Api.DTOs.SportsCity
{
    public class TeamDTO
    {
        public int Id { get; set; }
        public string Name { get; set; } = null!;
        public int SportId { get; set; }
        public List<PlayerDTO>? Players { get; set; } // Include players if needed
        public bool IsApproved { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public int TotalPoints { get; set; } // Readonly calculated from Players
    }
}
