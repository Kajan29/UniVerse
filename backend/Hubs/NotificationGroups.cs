namespace UniVerse.Api.Hubs;

public static class NotificationGroups
{
    public const string Admins = "admins";

    public static string User(int userId) => $"user:{userId}";
}