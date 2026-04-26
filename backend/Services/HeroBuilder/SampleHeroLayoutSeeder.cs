using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models;
using AdminModel = UniVerse.Api.Models.Authentication.Admin;

namespace UniVerse.Api.Services.HeroBuilder;

public static class SampleHeroLayoutSeeder
{
    public static async Task<int> SeedAsync(AppDbContext context, AdminModel? admin, CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var samples = GetSampleHeroLayouts();
        var changedCount = 0;
        var hasExistingPublishedLayout = await context.HeroLayouts.AnyAsync(l =>
            l.IsPublished
            && !l.IsDeleted
            && !l.Name.StartsWith("Sample Hero:"),
            cancellationToken);

        foreach (var sample in samples)
        {
            var layout = await context.HeroLayouts
                .FirstOrDefaultAsync(l => l.Name == sample.Name && !l.IsDeleted, cancellationToken);
            var layoutJson = BuildHeroLayoutJson(sample);
            var isPublished = sample.IsPublished && !hasExistingPublishedLayout;

            if (layout == null)
            {
                layout = new HeroLayout
                {
                    Name = sample.Name,
                    LayoutJson = layoutJson,
                    IsPublished = isPublished,
                    ApprovalStatus = HeroApprovalStatuses.Approved,
                    CreatedAtUtc = now.AddDays(-sample.AgeDays),
                    UpdatedAtUtc = now.AddHours(-sample.AgeHours),
                    ReviewedAtUtc = now.AddHours(-sample.AgeHours),
                    CreatedByAdminId = admin?.Id,
                    UpdatedByAdminId = admin?.Id,
                    ReviewedByAdminId = admin?.Id,
                    ReviewNotes = "Seeded sample hero layout for the Media Club dashboard.",
                    ThumbnailUrl = sample.ImageUrl,
                    Version = 1
                };

                context.HeroLayouts.Add(layout);
            }
            else
            {
                layout.LayoutJson = layoutJson;
                layout.IsPublished = isPublished;
                layout.ApprovalStatus = HeroApprovalStatuses.Approved;
                layout.UpdatedAtUtc = now.AddHours(-sample.AgeHours);
                layout.ReviewedAtUtc = now.AddHours(-sample.AgeHours);
                layout.UpdatedByAdminId = admin?.Id;
                layout.ReviewedByAdminId = admin?.Id;
                layout.ReviewNotes = "Seeded sample hero layout for the Media Club dashboard.";
                layout.ThumbnailUrl = sample.ImageUrl;
                layout.Version++;
            }

            changedCount++;
        }

        return changedCount;
    }

    private static List<SampleHeroLayout> GetSampleHeroLayouts()
    {
        return new List<SampleHeroLayout>
        {
            new(
                "Sample Hero: Campus Stories Live",
                "Campus Stories Live",
                "Capture the week through student voices, events, and the moments that make UniVerse feel alive.",
                "Media Club / Homepage Feature",
                "Explore Gallery",
                "/gallery",
                "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1600",
                "#06B6D4",
                true,
                6,
                2),
            new(
                "Sample Hero: Innovation Week",
                "Innovation Week",
                "A cinematic spotlight for tech talks, project demos, startup pitches, and research showcases.",
                "Events / Featured Campaign",
                "View Events",
                "/events",
                "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1600",
                "#A855F7",
                false,
                5,
                8),
            new(
                "Sample Hero: Sports City Matchday",
                "Sports City Matchday",
                "Showcase fixtures, court bookings, match results, and the energy around campus athletics.",
                "Sports / Live Coverage",
                "Open Sports",
                "/sports",
                "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1600",
                "#22C55E",
                false,
                4,
                18),
            new(
                "Sample Hero: Study Spaces Open",
                "Study Spaces Open",
                "Promote quiet rooms, seat reservations, library highlights, and exam-season support in one clean hero.",
                "Academic / Student Services",
                "Book a Seat",
                "/study-area",
                "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1600",
                "#F59E0B",
                false,
                3,
                12),
            new(
                "Sample Hero: Creative Media Fest",
                "Creative Media Fest",
                "A bold hero for photo walks, short films, poster drops, student performances, and media exhibitions.",
                "Media Club / Festival",
                "Create Poster",
                "/media/ai-poster",
                "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600",
                "#EC4899",
                false,
                2,
                5)
        };
    }

    private static string BuildHeroLayoutJson(SampleHeroLayout sample)
    {
        var layout = new
        {
            name = sample.Name,
            elements = new object[]
            {
                new
                {
                    id = $"hero_image_{Slugify(sample.Title)}",
                    type = "image",
                    name = "Hero Image",
                    x = 0,
                    y = 0,
                    width = 1200,
                    height = 600,
                    rotation = 0,
                    scaleX = 1,
                    scaleY = 1,
                    opacity = 0.92,
                    visible = true,
                    locked = true,
                    animation = "fade",
                    animationDuration = 900,
                    properties = new
                    {
                        src = sample.ImageUrl,
                        opacity = 1,
                        cornerRadius = 0,
                        objectFit = "cover"
                    },
                    zIndex = 1
                },
                new
                {
                    id = $"hero_eyebrow_{Slugify(sample.Title)}",
                    type = "text",
                    name = "Eyebrow",
                    x = 88,
                    y = 106,
                    width = 420,
                    height = 44,
                    rotation = 0,
                    scaleX = 1,
                    scaleY = 1,
                    opacity = 1,
                    visible = true,
                    locked = false,
                    animation = "slide-down",
                    animationDuration = 700,
                    properties = CreateTextProperties(sample.Eyebrow, 20, sample.AccentColor, "bold", 1.1),
                    zIndex = 2
                },
                new
                {
                    id = $"hero_title_{Slugify(sample.Title)}",
                    type = "text",
                    name = "Title",
                    x = 86,
                    y = 158,
                    width = 620,
                    height = 176,
                    rotation = 0,
                    scaleX = 1,
                    scaleY = 1,
                    opacity = 1,
                    visible = true,
                    locked = false,
                    animation = "slide-right",
                    animationDuration = 850,
                    properties = CreateTextProperties(sample.Title, 58, "#FFFFFF", "bold", 1.02),
                    zIndex = 3
                },
                new
                {
                    id = $"hero_subtitle_{Slugify(sample.Title)}",
                    type = "text",
                    name = "Subtitle",
                    x = 90,
                    y = 348,
                    width = 560,
                    height = 96,
                    rotation = 0,
                    scaleX = 1,
                    scaleY = 1,
                    opacity = 0.96,
                    visible = true,
                    locked = false,
                    animation = "slide-up",
                    animationDuration = 950,
                    properties = CreateTextProperties(sample.Subtitle, 24, "#F8FAFC", "normal", 1.3),
                    zIndex = 4
                },
                new
                {
                    id = $"hero_button_{Slugify(sample.Title)}",
                    type = "button",
                    name = "Primary Button",
                    x = 90,
                    y = 476,
                    width = 210,
                    height = 58,
                    rotation = 0,
                    scaleX = 1,
                    scaleY = 1,
                    opacity = 1,
                    visible = true,
                    locked = false,
                    animation = "scale",
                    animationDuration = 1050,
                    properties = new
                    {
                        label = sample.ButtonLabel,
                        fontSize = 17,
                        fontFamily = "Arial",
                        fontWeight = "bold",
                        textColor = "#0F172A",
                        backgroundColor = "#FFFFFF",
                        hoverTextColor = "#FFFFFF",
                        hoverBackgroundColor = sample.AccentColor,
                        borderRadius = 12,
                        borderWidth = 0,
                        borderColor = "#FFFFFF",
                        hoverBorderColor = sample.AccentColor,
                        paddingX = 24,
                        paddingY = 12,
                        linkUrl = sample.ButtonUrl,
                        openInNewTab = false,
                        icon = "arrow-right",
                        shadowColor = "rgba(15, 23, 42, 0.28)",
                        shadowBlur = 12
                    },
                    zIndex = 5
                }
            },
            canvasWidth = 1200,
            canvasHeight = 600,
            backgroundColor = "#0F172A",
            backgroundImage = sample.ImageUrl,
            gridSize = 10
        };

        return System.Text.Json.JsonSerializer.Serialize(layout);
    }

    private static object CreateTextProperties(string content, int fontSize, string color, string fontWeight, double lineHeight)
    {
        return new
        {
            content,
            fontSize,
            fontFamily = "Arial",
            fontWeight,
            color,
            align = "left",
            lineHeight,
            letterSpacing = 0,
            shadowColor = "rgba(0, 0, 0, 0.55)",
            shadowBlur = 14,
            shadowOffsetX = 0,
            shadowOffsetY = 4
        };
    }

    private static string Slugify(string value)
    {
        return new string(value
            .ToLowerInvariant()
            .Select(ch => char.IsLetterOrDigit(ch) ? ch : '_')
            .ToArray()).Trim('_');
    }

    private sealed record SampleHeroLayout(
        string Name,
        string Title,
        string Subtitle,
        string Eyebrow,
        string ButtonLabel,
        string ButtonUrl,
        string ImageUrl,
        string AccentColor,
        bool IsPublished,
        int AgeDays,
        int AgeHours);
}
