namespace UniVerse.Api.DTOs.SportsCity
{
    /// <summary>
    /// DTO for student's points in a specific sport type.
    /// </summary>
    public class StudentSportPointsDto
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string StudentName { get; set; } = null!;
        public string StudentEmail { get; set; } = null!;
        public string SportType { get; set; } = null!;
        public int Year { get; set; }
        public int Month { get; set; }
        public int MonthlyPoints { get; set; }
        public int UsedPoints { get; set; }
        public int RemainingPoints { get; set; }
    }
}
