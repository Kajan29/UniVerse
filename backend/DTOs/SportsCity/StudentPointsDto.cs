namespace UniVerse.Api.DTOs.SportsCity
{
    public class StudentPointsDto
    {
        public int StudentId { get; set; }
        public string StudentName { get; set; } = null!;
        public string StudentEmail { get; set; } = null!;
        public int Year { get; set; }
        public int Month { get; set; }
        public int TotalPoints { get; set; }
        public int PointsUsed { get; set; }
        public int RemainingPoints { get; set; }
    }
}
