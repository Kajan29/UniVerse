using System.Text;
using System.Text.Json;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.Admin;

// Generates AI-assisted and rule-based study room furniture templates for the admin room designer.
public class StudyRoomTemplateService : IStudyRoomTemplateService
{
    private static readonly HashSet<string> AllowedFurnitureTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "one-side-2chair",
        "double-side-2chair",
        "double-side-3chair"
    };

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<StudyRoomTemplateService> _logger;

    public StudyRoomTemplateService(HttpClient httpClient, IConfiguration configuration, ILogger<StudyRoomTemplateService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    // Builds templates by trying Gemini first and falling back to deterministic layouts when needed.
    public async Task<StudyRoomTemplateResponseDto> GenerateTemplatesAsync(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> currentFurniture,
        int templateCount,
        CancellationToken cancellationToken = default)
    {
        var boundedTemplateCount = Math.Clamp(templateCount, 1, 6);
        var fallbackTemplates = GenerateFallbackTemplates(room, currentFurniture, boundedTemplateCount);

        var apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
                     ?? _configuration["Gemini:ApiKey"]
                     ?? string.Empty;

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return new StudyRoomTemplateResponseDto
            {
                UsedAi = false,
                Message = "Gemini API key not configured. Generated rule-based templates.",
                Templates = fallbackTemplates
            };
        }

        try
        {
            var aiTemplates = await GenerateGeminiTemplatesAsync(room, currentFurniture, boundedTemplateCount, apiKey, cancellationToken);
            if (aiTemplates.Count == 0)
            {
                return new StudyRoomTemplateResponseDto
                {
                    UsedAi = false,
                    Message = "Gemini could not return valid layouts. Generated rule-based templates.",
                    Templates = fallbackTemplates
                };
            }

            var mergedTemplates = MergeTemplates(aiTemplates, fallbackTemplates, boundedTemplateCount);

            return new StudyRoomTemplateResponseDto
            {
                UsedAi = true,
                Message = "AI templates generated and refined for full-room usage.",
                Templates = mergedTemplates
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Gemini template generation failed. Using fallback templates.");
            return new StudyRoomTemplateResponseDto
            {
                UsedAi = false,
                Message = "AI generation failed. Generated rule-based templates.",
                Templates = fallbackTemplates
            };
        }
    }

    // Merges AI and fallback templates while preserving order and enforcing the requested limit.
    private static List<StudyRoomTemplateDto> MergeTemplates(
        List<StudyRoomTemplateDto> aiTemplates,
        List<StudyRoomTemplateDto> fallbackTemplates,
        int limit)
    {
        var merged = new List<StudyRoomTemplateDto>();

        foreach (var template in aiTemplates)
        {
            if (merged.Count >= limit)
            {
                break;
            }

            merged.Add(template);
        }

        foreach (var template in fallbackTemplates)
        {
            if (merged.Count >= limit)
            {
                break;
            }

            if (merged.Any(item => item.TemplateId.Equals(template.TemplateId, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            merged.Add(template);
        }

        return merged;
    }

    // Sends a prompt to Gemini, parses the response, and normalizes each returned template.
    private async Task<List<StudyRoomTemplateDto>> GenerateGeminiTemplatesAsync(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> currentFurniture,
        int templateCount,
        string apiKey,
        CancellationToken cancellationToken)
    {
        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={apiKey}";

        var prompt = BuildPrompt(room, currentFurniture, templateCount);
        var requestPayload = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new { text = prompt }
                    }
                }
            },
            generationConfig = new
            {
                temperature = 0.35,
                topP = 0.85,
                maxOutputTokens = 8192
            }
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = new StringContent(JsonSerializer.Serialize(requestPayload), Encoding.UTF8, "application/json")
        };

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException($"Gemini API error ({response.StatusCode}): {body}");
        }

        var candidateText = ExtractGeminiText(body);
        if (string.IsNullOrWhiteSpace(candidateText))
        {
            return new List<StudyRoomTemplateDto>();
        }

        var cleaned = StripMarkdownCodeFence(candidateText);
        using var doc = JsonDocument.Parse(cleaned);

        if (!doc.RootElement.TryGetProperty("templates", out var templatesElement) || templatesElement.ValueKind != JsonValueKind.Array)
        {
            return new List<StudyRoomTemplateDto>();
        }

        var templates = new List<StudyRoomTemplateDto>();
        var index = 1;
        foreach (var template in templatesElement.EnumerateArray())
        {
            if (templates.Count >= templateCount)
            {
                break;
            }

            var normalized = NormalizeTemplate(template, room, currentFurniture, index++);
            if (normalized != null)
            {
                templates.Add(normalized);
            }
        }

        return templates;
    }

    // Builds the Gemini prompt with room geometry, inventory counts, and spacing rules.
    private static string BuildPrompt(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> currentFurniture, int templateCount)
    {
        var inventoryCounts = currentFurniture
            .GroupBy(f => f.Type)
            .Select(g => new { type = g.Key, count = g.Count(), length = g.First().Length, width = g.First().Width })
            .ToList();
        var furnitureJson = JsonSerializer.Serialize(inventoryCounts);
        var totalTables = currentFurniture.Count;

        const int wallMargin = 30;
        var usableW = room.Width - wallMargin * 2;
        var usableH = room.Height - wallMargin * 2;

        // Calculate ideal uniform gap based on room size and table count
        var maxTableLength = currentFurniture.Count > 0 ? currentFurniture.Max(f => Math.Max(f.Length, f.Width)) : 90;
        var avgTableLength = currentFurniture.Count > 0 ? (int)currentFurniture.Average(f => f.Length) : 90;
        var avgTableWidth = currentFurniture.Count > 0 ? (int)currentFurniture.Average(f => f.Width) : 70;

        // With 50% max area utilization, compute generous spacing to fill the room
        var totalFurnitureArea = currentFurniture.Sum(f => f.Length * f.Width);
        var roomArea = usableW * usableH;
        var freeArea = Math.Max(1, roomArea - totalFurnitureArea);
        var gapBudgetPerTable = totalTables > 0 ? (int)Math.Sqrt(freeArea / totalTables) : 80;
        var uniformGap = Math.Max(50, Math.Min(120, gapBudgetPerTable));
        var entranceWalkway = Math.Max(70, room.Width / 6);

        // Pre-calculate an ideal grid for the prompt
        var idealCols = Math.Max(1, usableW / (avgTableLength + uniformGap));
        var idealRows = Math.Max(1, (int)Math.Ceiling((double)totalTables / idealCols));

        var sb = new StringBuilder();
        sb.AppendLine("You are a professional interior space planner. Your task: place furniture in a room with PERFECT uniform spacing, clean alignment, and an organized grid-based layout.");
        sb.AppendLine();
        sb.AppendLine("=== ROOM ===");
        sb.AppendLine($"Total size: {room.Width}px wide × {room.Height}px tall");
        sb.AppendLine($"Shape: {room.Shape}");
        sb.AppendLine($"Entrance: {room.EntranceSide} side");
        sb.AppendLine($"Wall margin: {wallMargin}px on all sides");
        sb.AppendLine($"Usable area: x=[{wallMargin}..{room.Width - wallMargin}], y=[{wallMargin}..{room.Height - wallMargin}] → {usableW}px × {usableH}px");
        sb.AppendLine();
        sb.AppendLine("=== FURNITURE INVENTORY (place ALL of them, exact counts) ===");
        sb.AppendLine(furnitureJson);
        sb.AppendLine($"Total tables: {totalTables}");
        sb.AppendLine();
        sb.AppendLine("=== TABLE DIMENSIONS (when rotation=0) ===");
        sb.AppendLine("- one-side-2chair: length=90, width=60 (chairs extend ~20px from one side)");
        sb.AppendLine("- double-side-2chair: length=90, width=80 (chairs extend ~20px from both sides)");
        sb.AppendLine("- double-side-3chair: length=120, width=80 (chairs extend ~20px from both sides)");
        sb.AppendLine("When rotation=90: the visual footprint swaps → occupies (width × length) pixels.");
        sb.AppendLine();
        sb.AppendLine("=== COORDINATE SYSTEM ===");
        sb.AppendLine("- (x, y) = TOP-LEFT corner of the table bounding box.");
        sb.AppendLine("- rotation=0: occupies [x, y] to [x+length, y+width].");
        sb.AppendLine("- rotation=90: visual footprint is [x, y] to [x+width, y+length] (swapped).");
        sb.AppendLine("- ONLY use rotation 0 or 90.");
        sb.AppendLine();
        sb.AppendLine("=== CRITICAL LAYOUT RULES ===");
        sb.AppendLine($"1. UNIFORM GAP: Use exactly {uniformGap}px gap between all adjacent tables (edge-to-edge). Every gap must be the same size.");
        sb.AppendLine($"2. WALL MARGIN: All furniture must be ≥ {wallMargin}px from room edges.");
        sb.AppendLine("3. GRID ALIGNMENT: Arrange tables in clean rows and columns. Tables in the same row share the same Y coordinate. Tables in the same column share the same X coordinate.");
        sb.AppendLine($"4. ENTRANCE CLEARANCE: Keep a {entranceWalkway}px wide walkway from the {room.EntranceSide} entrance into the room center. No tables in this corridor.");
        sb.AppendLine("5. NO OVERLAPPING: Table bounding boxes must NEVER intersect or touch. Minimum {uniformGap}px clear space between every pair of tables.");
        sb.AppendLine("6. USE FULL ROOM: Spread tables across the ENTIRE usable area evenly. Do not cluster. The layout must fill the room edge-to-edge.");
        sb.AppendLine("7. CENTER the entire arrangement within the usable area for visual balance.");
        sb.AppendLine($"8. AREA LIMIT: Furniture must not exceed 50% of room area. Use the remaining 50%+ for generous walkways and spacing between tables.");
        sb.AppendLine();
        sb.AppendLine("=== HOW TO CALCULATE POSITIONS (follow this method) ===");
        sb.AppendLine($"Suggested grid: ~{idealCols} columns × {idealRows} rows");
        sb.AppendLine("Step 1: Decide number of columns (cols) and rows that fit the inventory.");
        sb.AppendLine($"Step 2: Calculate column step = usable_width / cols = {usableW / Math.Max(1, idealCols)}px");
        sb.AppendLine($"Step 3: Calculate row step = usable_height / rows = {usableH / Math.Max(1, idealRows)}px");
        sb.AppendLine($"Step 4: For table at (row r, col c): x = {wallMargin} + c × step_x + (step_x - table_length) / 2, y = {wallMargin} + r × step_y + (step_y - table_width) / 2");
        sb.AppendLine("Step 5: This centers each table in its grid cell with equal gaps everywhere.");
        sb.AppendLine("Step 6: Verify no table's right edge (x+length) exceeds " + (room.Width - wallMargin) + " and bottom edge (y+width) exceeds " + (room.Height - wallMargin) + ".");
        sb.AppendLine();
        sb.AppendLine("=== DESIGN QUALITY CHECKLIST ===");
        sb.AppendLine("✓ All horizontal gaps between adjacent tables are equal");
        sb.AppendLine("✓ All vertical gaps between adjacent rows are equal");
        sb.AppendLine("✓ Tables in the same row have identical Y values");
        sb.AppendLine("✓ Tables in the same column have identical X values");
        sb.AppendLine("✓ Layout is visually symmetric/balanced");
        sb.AppendLine("✓ Larger tables (6-chair) placed centrally, smaller ones at edges");
        sb.AppendLine("✓ Walking paths between rows are clear and uniform width");
        sb.AppendLine();
        sb.AppendLine($"=== OUTPUT: Exactly {templateCount} templates as JSON ===");
        sb.AppendLine("Each template MUST use a distinctly different strategy:");
        sb.AppendLine("1) Equal Grid — perfectly uniform rows & columns with identical gaps everywhere.");
        sb.AppendLine("2) Linear Rows — straight parallel rows with a wider aisle every 2 rows.");
        sb.AppendLine("3) Cross Layout — vertical strip + horizontal strip forming a '+' / cross pattern with open corners.");
        sb.AppendLine("4) Perimeter — tables placed along the walls facing inward, center left open.");
        sb.AppendLine("5) Classroom — compact forward-facing rows optimized for a front-of-room view.");
        sb.AppendLine("All layouts must look organized, balanced, and professional. DO NOT cluster tables randomly.");
        sb.AppendLine("Return ONLY valid JSON (no markdown, no explanation, no comments):");
        sb.AppendLine("{");
        sb.AppendLine("  \"templates\": [");
        sb.AppendLine("    {");
        sb.AppendLine("      \"name\": \"Layout Name\",");
        sb.AppendLine("      \"description\": \"Brief strategy description\",");
        sb.AppendLine("      \"furniture\": [");
        sb.AppendLine("        { \"type\": \"one-side-2chair\", \"length\": 90, \"width\": 60, \"x\": 30, \"y\": 30, \"rotation\": 0, \"hasPlug\": false, \"label\": \"Table 1\" }");
        sb.AppendLine("      ]");
        sb.AppendLine("    }");
        sb.AppendLine("  ]");
        sb.AppendLine("}");

        return sb.ToString();
    }

    // Extracts the text payload from Gemini's nested response format.
    private static string ExtractGeminiText(string responseBody)
    {
        using var doc = JsonDocument.Parse(responseBody);
        if (!doc.RootElement.TryGetProperty("candidates", out var candidates) || candidates.ValueKind != JsonValueKind.Array)
        {
            return string.Empty;
        }

        foreach (var candidate in candidates.EnumerateArray())
        {
            if (!candidate.TryGetProperty("content", out var content))
            {
                continue;
            }

            if (!content.TryGetProperty("parts", out var parts) || parts.ValueKind != JsonValueKind.Array)
            {
                continue;
            }

            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("text", out var textValue) && textValue.ValueKind == JsonValueKind.String)
                {
                    return textValue.GetString() ?? string.Empty;
                }
            }
        }

        return string.Empty;
    }

    // Removes Markdown fences so the AI response can be parsed as raw JSON.
    private static string StripMarkdownCodeFence(string input)
    {
        var text = input.Trim();
        if (!text.StartsWith("```") || !text.EndsWith("```"))
        {
            return text;
        }

        var firstLineBreak = text.IndexOf('\n');
        if (firstLineBreak < 0)
        {
            return text.Trim('`');
        }

        var inner = text[(firstLineBreak + 1)..];
        var lastFence = inner.LastIndexOf("```");
        return lastFence >= 0 ? inner[..lastFence].Trim() : inner.Trim();
    }

    // Validates an AI-generated template, clamps coordinates, and aligns the furniture with the room inventory.
    private static StudyRoomTemplateDto? NormalizeTemplate(JsonElement element, StudyRoomLayout room, List<StudyRoomFurnitureItemDto> currentFurniture, int index)
    {
        if (!element.TryGetProperty("furniture", out var furnitureElement) || furnitureElement.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        var furniture = new List<StudyRoomFurnitureItemDto>();
        var tableNumber = 1;
        foreach (var item in furnitureElement.EnumerateArray())
        {
            if (!item.TryGetProperty("type", out var typeEl) || typeEl.ValueKind != JsonValueKind.String)
            {
                continue;
            }

            var type = (typeEl.GetString() ?? string.Empty).Trim().ToLowerInvariant();
            if (!AllowedFurnitureTypes.Contains(type))
            {
                continue;
            }

            var length = Clamp(item.TryGetProperty("length", out var lengthEl) ? lengthEl.GetInt32() : GetDefaultSize(type).length, 60, 220);
            var width = Clamp(item.TryGetProperty("width", out var widthEl) ? widthEl.GetInt32() : GetDefaultSize(type).width, 50, 160);

            var rawRotation = item.TryGetProperty("rotation", out var rEl) ? rEl.GetInt32() : 0;
            var normalizedRotation = NormalizeRotation(rawRotation);

            // Swap dimensions for rotated items when clamping position
            var effW = normalizedRotation is 90 or 270 ? width : length;
            var effH = normalizedRotation is 90 or 270 ? length : width;

            var x = Clamp(item.TryGetProperty("x", out var xEl) ? xEl.GetInt32() : 0, 0, Math.Max(0, room.Width - effW));
            var y = Clamp(item.TryGetProperty("y", out var yEl) ? yEl.GetInt32() : 0, 0, Math.Max(0, room.Height - effH));

            var hasPlug = item.TryGetProperty("hasPlug", out var plugEl) && plugEl.ValueKind == JsonValueKind.True;
            var label = item.TryGetProperty("label", out var labelEl) && labelEl.ValueKind == JsonValueKind.String
                ? (labelEl.GetString() ?? string.Empty).Trim()
                : $"Table {tableNumber}";

            furniture.Add(new StudyRoomFurnitureItemDto
            {
                Id = $"tpl-{index}-{tableNumber}",
                Type = type,
                Length = length,
                Width = width,
                X = x,
                Y = y,
                Rotation = normalizedRotation,
                TableNumber = tableNumber,
                HasPlug = hasPlug,
                Label = string.IsNullOrWhiteSpace(label) ? $"Table {tableNumber}" : label
            });

            tableNumber++;
        }

        if (furniture.Count == 0)
        {
            return null;
        }

        if (!MatchesInventory(currentFurniture, furniture))
        {
            // Try to fix minor count mismatches by trimming excess items
            var expectedCounts = currentFurniture
                .GroupBy(item => (item.Type ?? "").Trim().ToLowerInvariant())
                .ToDictionary(g => g.Key, g => g.Count());
            var byType = furniture.GroupBy(f => (f.Type ?? "").Trim().ToLowerInvariant()).ToDictionary(g => g.Key, g => g.ToList());
            var fixedFurniture = new List<StudyRoomFurnitureItemDto>();
            foreach (var kv in expectedCounts)
            {
                if (byType.TryGetValue(kv.Key, out var ofType))
                    fixedFurniture.AddRange(ofType.Take(kv.Value));
            }
            if (fixedFurniture.Count == currentFurniture.Count)
                furniture = fixedFurniture;
            else
                return null;
        }

        // Shift any furniture that overlaps the entrance lane instead of discarding the whole template
        var entranceLane = GetEntranceLane(room, 18);
        foreach (var item in furniture)
        {
            var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
            if (Intersects(vx, vy, vw, vh, entranceLane))
            {
                ShiftOutOfLane(item, entranceLane, room, 30);
            }
        }

        // Post-process: equalize gaps and resolve overlaps for a clean look
        EqualizeGaps(furniture, room);
        ResolveOverlaps(furniture, room, entranceLane, 30);

        var usedArea = furniture.Sum(item => item.Length * item.Width);
        var roomArea = Math.Max(1, room.Width * room.Height);

        var name = element.TryGetProperty("name", out var nameEl) && nameEl.ValueKind == JsonValueKind.String
            ? (nameEl.GetString() ?? $"AI Template {index}").Trim()
            : $"AI Template {index}";
        var description = element.TryGetProperty("description", out var descEl) && descEl.ValueKind == JsonValueKind.String
            ? (descEl.GetString() ?? string.Empty).Trim()
            : "AI-generated layout";

        return new StudyRoomTemplateDto
        {
            TemplateId = $"ai-{index}",
            Name = string.IsNullOrWhiteSpace(name) ? $"AI Template {index}" : name,
            Description = string.IsNullOrWhiteSpace(description) ? "AI-generated layout" : description,
            SpaceUsageRatio = Math.Round((decimal)usedArea / roomArea, 4),
            Furniture = furniture
        };
    }

    // Creates deterministic layouts that can be used when Gemini is missing or returns invalid output.
    private static List<StudyRoomTemplateDto> GenerateFallbackTemplates(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> currentFurniture, int templateCount)
    {
        var inventory = currentFurniture
            .Select((f, index) => new StudyRoomFurnitureItemDto
            {
                Id = $"base-{index + 1}",
                Type = f.Type,
                Length = f.Length > 0 ? f.Length : GetDefaultSize(f.Type).length,
                Width = f.Width > 0 ? f.Width : GetDefaultSize(f.Type).width,
                X = 0,
                Y = 0,
                Rotation = NormalizeRotation(f.Rotation),
                TableNumber = index + 1,
                HasPlug = f.HasPlug,
                Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {index + 1}" : f.Label
            })
            .OrderByDescending(item => GetTablePriority(item.Type))
            .ThenByDescending(item => item.Length * item.Width)
            .ToList();

        var templates = new List<StudyRoomTemplateDto>();
        var builders = new Func<StudyRoomLayout, List<StudyRoomFurnitureItemDto>, StudyRoomTemplateDto>[]
        {
            BuildUniformGridTemplate,
            BuildLinearRowsTemplate,
            BuildCrossLayoutTemplate,
            BuildPerimeterTemplate,
            BuildClassroomStyleTemplate
        };

        for (var i = 0; i < Math.Min(templateCount, builders.Length); i++)
        {
            templates.Add(builders[i](room, inventory));
        }

        return templates;
    }

    // Places the inventory in a simple grid with identical spacing between all tables.
    private static StudyRoomTemplateDto BuildUniformGridTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceUniformGrid(room, inventory, zigzag: false, rotateAll: false);
        return BuildTemplate("fallback-grid", "Equal Grid", "Perfectly equal spacing in rows and columns — clean, symmetric, balanced.", room, placed);
    }

    // Places furniture in rows for a classroom-style or reading-room layout.
    private static StudyRoomTemplateDto BuildLinearRowsTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceLinearRows(room, inventory);
        return BuildTemplate("fallback-linear", "Linear Rows", "Straight parallel rows with wide aisles — library-style reading layout.", room, placed);
    }

    // Uses a cross-shaped distribution so the center stays open while furniture fills the room.
    private static StudyRoomTemplateDto BuildCrossLayoutTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceCrossLayout(room, inventory);
        return BuildTemplate("fallback-cross", "Cross Layout", "Tables in a cross / plus pattern with open corners for movement.", room, placed);
    }

    // Pushes tables toward the walls and keeps the middle open for circulation.
    private static StudyRoomTemplateDto BuildPerimeterTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlacePerimeterLayout(room, inventory);
        return BuildTemplate("fallback-perimeter", "Perimeter Layout", "Tables lining the walls with an open center area.", room, placed);
    }

    // Creates a lecture-style arrangement with a front gap near the entrance side.
    private static StudyRoomTemplateDto BuildClassroomStyleTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceClassroomLayout(room, inventory);
        return BuildTemplate("fallback-classroom", "Classroom Style", "Compact forward-facing rows with a front stage gap — lecture-hall style.", room, placed);
    }

    // Wraps the furniture list into a template DTO and calculates the approximate space usage.
    private static StudyRoomTemplateDto BuildTemplate(string id, string name, string description, StudyRoomLayout room, List<StudyRoomFurnitureItemDto> furniture)
    {
        var usedArea = furniture.Sum(item => item.Length * item.Width);
        var roomArea = Math.Max(1, room.Width * room.Height);
        return new StudyRoomTemplateDto
        {
            TemplateId = id,
            Name = name,
            Description = description,
            SpaceUsageRatio = Math.Round((decimal)usedArea / roomArea, 4),
            Furniture = furniture
        };
    }

    /// <summary>
    /// Places furniture in a clean uniform grid with equal spacing.
    /// Centers the entire arrangement in the usable area for visual balance.
    /// </summary>
    // Places furniture in a clean uniform grid with equal spacing and room-centered alignment.
    private static List<StudyRoomFurnitureItemDto> PlaceUniformGrid(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory,
        bool zigzag,
        bool rotateAll,
        bool compactRows = false)
    {
        const int margin = 30;

        var result = new List<StudyRoomFurnitureItemDto>();
        var lane = GetEntranceLane(room, 20);
        var entranceSide = room.EntranceSide;
        var count = inventory.Count;
        if (count == 0) return result;

        // Compute gap that actually fits all items in the room
        // (minGap computed after maxVisW/maxVisH are known)

        // Determine effective dimensions for each item
        var items = inventory.Select((f, i) =>
        {
            var clone = new StudyRoomFurnitureItemDto
            {
                Id = f.Id,
                Type = f.Type,
                Length = f.Length,
                Width = f.Width,
                TableNumber = i + 1,
                HasPlug = f.HasPlug,
                Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {i + 1}" : f.Label,
            };
            if (rotateAll)
                clone.Rotation = GetEntranceAwareRotation(entranceSide, clone.Type) == 0 ? 90 : 0;
            else
                clone.Rotation = GetEntranceAwareRotation(entranceSide, clone.Type);
            return clone;
        }).ToList();

        // Find the maximum visual dimensions across all items
        var maxVisW = 0;
        var maxVisH = 0;
        foreach (var item in items)
        {
            var (vw, vh) = GetEffectiveDimensions(item);
            maxVisW = Math.Max(maxVisW, vw);
            maxVisH = Math.Max(maxVisH, vh);
        }

        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;

        // Compute minGap: find the largest gap that still fits all items in a grid
        var minGap = ComputeFittingGap(count, maxVisW, maxVisH, usableW, usableH);

        // Calculate the best grid dimensions
        var cellW = maxVisW + minGap;
        var cellH = maxVisH + minGap;
        var cols = Math.Max(1, Math.Min(count, usableW / Math.Max(1, cellW)));
        var rows = Math.Max(1, (int)Math.Ceiling((double)count / cols));

        // Compact rows: use more columns, fewer rows
        if (compactRows && cols < count)
        {
            cols = Math.Min(count, Math.Max(cols, usableW / Math.Max(1, maxVisW + minGap / 2)));
            rows = Math.Max(1, (int)Math.Ceiling((double)count / cols));
        }

        // If rows overflow vertically, add more columns
        while (rows > 1 && rows * cellH > usableH && cols < count)
        {
            cols++;
            rows = Math.Max(1, (int)Math.Ceiling((double)count / cols));
        }

        // Calculate uniform spacing to CENTER the grid in the usable area
        var totalGridW = cols * maxVisW;
        var totalGridH = rows * maxVisH;
        var gapX = cols > 1 ? (usableW - totalGridW) / (cols + 1) : (usableW - maxVisW) / 2;
        var gapY = rows > 1 ? (usableH - totalGridH) / (rows + 1) : (usableH - maxVisH) / 2;
        gapX = Math.Max(minGap, gapX);
        gapY = Math.Max(minGap, gapY);

        // Starting offset to center the grid
        var startX = margin + gapX;
        var startY = margin + gapY;

        // If uniform gaps make things go out of bounds, recalculate with tighter spacing
        if (startX + (cols - 1) * (maxVisW + gapX) + maxVisW > room.Width - margin)
        {
            gapX = cols > 1 ? Math.Max(minGap, (usableW - cols * maxVisW) / (cols + 1)) : minGap;
            startX = margin + gapX;
        }
        if (startY + (rows - 1) * (maxVisH + gapY) + maxVisH > room.Height - margin)
        {
            gapY = rows > 1 ? Math.Max(minGap, (usableH - rows * maxVisH) / (rows + 1)) : minGap;
            startY = margin + gapY;
        }

        var stepX = maxVisW + gapX;
        var stepY = maxVisH + gapY;

        // Generate grid positions
        var slots = new List<(int x, int y)>();
        for (var r = 0; r < rows; r++)
        {
            var rowOffsetX = (zigzag && r % 2 == 1) ? stepX / 2 : 0;
            for (var c = 0; c < cols; c++)
            {
                if (slots.Count >= count) break;
                var slotX = (int)(startX + c * stepX + rowOffsetX);
                var slotY = (int)(startY + r * stepY);

                // Clamp to room bounds
                slotX = Clamp(slotX, margin, Math.Max(margin, room.Width - maxVisW - margin));
                slotY = Clamp(slotY, margin, Math.Max(margin, room.Height - maxVisH - margin));

                slots.Add((slotX, slotY));
            }
        }

        // Place each item at its grid slot
        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];

            if (i < slots.Count)
            {
                var (sx, sy) = slots[i];
                var (effW, effH) = GetEffectiveDimensions(item);

                // Center the item within the cell (since items may be smaller than maxVisW/maxVisH)
                var offsetX = (maxVisW - effW) / 2;
                var offsetY = (maxVisH - effH) / 2;

                // For rotated items, adjust stored x/y to align the visual center
                if (NormalizeRotation(item.Rotation) is 90 or 270)
                {
                    var cx = sx + offsetX + effW / 2;
                    var cy = sy + offsetY + effH / 2;
                    item.X = cx - item.Length / 2;
                    item.Y = cy - item.Width / 2;
                }
                else
                {
                    item.X = sx + offsetX;
                    item.Y = sy + offsetY;
                }

                // Ensure within bounds
                item.X = Clamp(item.X, margin, Math.Max(margin, room.Width - item.Length - margin));
                item.Y = Clamp(item.Y, margin, Math.Max(margin, room.Height - item.Width - margin));

                // If overlapping entrance lane, shift it
                var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
                if (Intersects(vx, vy, vw, vh, lane))
                {
                    ShiftOutOfLane(item, lane, room, margin);
                }
            }
            else
            {
                // Overflow: try to place anywhere
                var placed = TryPlaceAnywhere(item, room, lane, result, 20, margin);
                if (!placed)
                {
                    item.X = Clamp(margin, margin, room.Width - item.Length - margin);
                    item.Y = Clamp(margin, margin, room.Height - item.Width - margin);
                }
            }

            result.Add(item);
        }

        // Post-process: resolve any remaining overlaps
        ResolveOverlaps(result, room, lane, margin);

        return result;
    }

    /// <summary>
    /// Places furniture in linear rows paired two-by-two with a wider aisle between each pair.
    /// All tables rotated 90° for a distinct visual compared to Equal Grid.
    /// </summary>
    // Places furniture in paired rows with a wider aisle between each pair.
    private static List<StudyRoomFurnitureItemDto> PlaceLinearRows(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory)
    {
        const int margin = 30;

        var result = new List<StudyRoomFurnitureItemDto>();
        var lane = GetEntranceLane(room, 20);
        var entranceSide = room.EntranceSide;
        var count = inventory.Count;
        if (count == 0) return result;

        // All tables get 90° rotation for a rotated-row look
        var items = inventory.Select((f, i) => new StudyRoomFurnitureItemDto
        {
            Id = f.Id, Type = f.Type, Length = f.Length, Width = f.Width,
            TableNumber = i + 1, HasPlug = f.HasPlug,
            Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {i + 1}" : f.Label,
            Rotation = 90,
        }).ToList();

        var maxVisW = 0; var maxVisH = 0;
        foreach (var item in items) { var (vw, vh) = GetEffectiveDimensions(item); maxVisW = Math.Max(maxVisW, vw); maxVisH = Math.Max(maxVisH, vh); }

        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;

        // Compute gaps that actually fit
        var baseGap = ComputeFittingGap(count, maxVisW, maxVisH, usableW, usableH);
        var tightGap = Math.Max(5, baseGap / 3);
        var aisleGap = Math.Max(baseGap, baseGap * 2);
        var colGap = baseGap;

        var cols = Math.Max(1, Math.Min(count, usableW / Math.Max(1, maxVisW + colGap)));
        var rows = Math.Max(1, (int)Math.Ceiling((double)count / cols));
        while (rows > 1 && rows * maxVisH + ((rows - 1) / 2) * aisleGap + (rows / 2) * tightGap > usableH && cols < count)
        { cols++; rows = Math.Max(1, (int)Math.Ceiling((double)count / cols)); }

        // Calculate pair-based Y positions
        var rowYs = new List<int>();
        var numPairs = (rows + 1) / 2;
        var pairHeight = 2 * maxVisH + tightGap;
        var totalH = numPairs * pairHeight - tightGap + Math.Max(0, numPairs - 1) * aisleGap - (rows % 2 == 1 ? maxVisH + tightGap : 0);
        var curY = margin + Math.Max(0, (usableH - totalH) / 2);
        for (var r = 0; r < rows; r++)
        {
            rowYs.Add(curY);
            curY += maxVisH + (r % 2 == 0 ? tightGap : aisleGap);
        }

        var gapX = cols > 1 ? Math.Max(colGap, (usableW - cols * maxVisW) / (cols + 1)) : (usableW - maxVisW) / 2;
        var startX = margin + gapX;

        var placed = 0;
        for (var r = 0; r < rows && placed < count; r++)
        {
            for (var c = 0; c < cols && placed < count; c++)
            {
                var item = items[placed];
                var (effW, effH) = GetEffectiveDimensions(item);
                var px = (int)(startX + c * (maxVisW + gapX) + (maxVisW - effW) / 2);
                var py = rowYs[r] + (maxVisH - effH) / 2;

                // Adjust for rotation
                var cx2 = px + effW / 2; var cy2 = py + effH / 2;
                item.X = cx2 - item.Length / 2; item.Y = cy2 - item.Width / 2;

                item.X = Clamp(item.X, margin, Math.Max(margin, room.Width - item.Length - margin));
                item.Y = Clamp(item.Y, margin, Math.Max(margin, room.Height - item.Width - margin));

                var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
                if (Intersects(vx, vy, vw, vh, lane)) ShiftOutOfLane(item, lane, room, margin);

                result.Add(item);
                placed++;
            }
        }

        ResolveOverlaps(result, room, lane, margin);
        return result;
    }

    /// <summary>
    /// Places furniture in a cross / plus pattern.
    /// A vertical band through the center and a horizontal band through the center;
    /// the four corners are deliberately left empty.
    /// </summary>
    // Places furniture in a cross / plus pattern and leaves the corners open.
    private static List<StudyRoomFurnitureItemDto> PlaceCrossLayout(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory)
    {
        const int margin = 30;

        var result = new List<StudyRoomFurnitureItemDto>();
        var lane = GetEntranceLane(room, 20);
        var entranceSide = room.EntranceSide;
        var count = inventory.Count;
        if (count == 0) return result;

        var items = inventory.Select((f, i) => new StudyRoomFurnitureItemDto
        {
            Id = f.Id, Type = f.Type, Length = f.Length, Width = f.Width,
            TableNumber = i + 1, HasPlug = f.HasPlug,
            Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {i + 1}" : f.Label,
            Rotation = GetEntranceAwareRotation(entranceSide, f.Type),
        }).ToList();

        var maxVisW = 0; var maxVisH = 0;
        foreach (var item in items) { var (vw, vh) = GetEffectiveDimensions(item); maxVisW = Math.Max(maxVisW, vw); maxVisH = Math.Max(maxVisH, vh); }

        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;
        var gap = ComputeFittingGap(count, maxVisW, maxVisH, usableW, usableH);
        var cellW = maxVisW + gap;
        var cellH = maxVisH + gap;

        // Compute full grid
        var totalCols = Math.Max(1, usableW / Math.Max(1, cellW));
        var totalRows = Math.Max(1, usableH / Math.Max(1, cellH));

        // The cross band is the middle columns and middle rows.
        // Widen the band until enough slots exist for all items.
        var bandCols = Math.Max(1, totalCols / 3);       // ~center third columns
        var bandRows = Math.Max(1, totalRows / 3);       // ~center third rows
        var colStart = (totalCols - bandCols) / 2;
        var rowStart = (totalRows - bandRows) / 2;

        // Increase band size if not enough slots
        while (true)
        {
            var slotCount = CountCrossSlots(totalCols, totalRows, colStart, bandCols, rowStart, bandRows);
            if (slotCount >= count || (bandCols >= totalCols && bandRows >= totalRows)) break;
            if (bandCols < totalCols) { bandCols += 2; colStart = Math.Max(0, (totalCols - bandCols) / 2); }
            if (bandRows < totalRows) { bandRows += 2; rowStart = Math.Max(0, (totalRows - bandRows) / 2); }
        }

        // Generate cross slots: a cell is in the cross if its column is in the vertical band OR its row is in the horizontal band
        var gapX = totalCols > 1 ? Math.Max(gap, (usableW - totalCols * maxVisW) / (totalCols + 1)) : (usableW - maxVisW) / 2;
        var gapY = totalRows > 1 ? Math.Max(gap, (usableH - totalRows * maxVisH) / (totalRows + 1)) : (usableH - maxVisH) / 2;
        var originX = margin + gapX;
        var originY = margin + gapY;

        var crossSlots = new List<(int x, int y)>();
        for (var r = 0; r < totalRows; r++)
        {
            for (var c = 0; c < totalCols; c++)
            {
                var inVertBand = c >= colStart && c < colStart + bandCols;
                var inHorzBand = r >= rowStart && r < rowStart + bandRows;
                if (!inVertBand && !inHorzBand) continue; // corner → skip

                var sx = (int)(originX + c * (maxVisW + gapX));
                var sy = (int)(originY + r * (maxVisH + gapY));
                crossSlots.Add((sx, sy));
            }
        }

        // Sort: center first, then outward — gives a nice fill order
        var cxRoom = room.Width / 2; var cyRoom = room.Height / 2;
        crossSlots = crossSlots
            .OrderBy(s => Distance(s.x + maxVisW / 2, s.y + maxVisH / 2, cxRoom, cyRoom))
            .Take(count)
            .ToList();

        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            if (i < crossSlots.Count)
            {
                var (sx, sy) = crossSlots[i];
                var (effW, effH) = GetEffectiveDimensions(item);
                var ox = (maxVisW - effW) / 2;
                var oy = (maxVisH - effH) / 2;

                if (NormalizeRotation(item.Rotation) is 90 or 270)
                { var cx = sx + ox + effW / 2; var cy = sy + oy + effH / 2; item.X = cx - item.Length / 2; item.Y = cy - item.Width / 2; }
                else { item.X = sx + ox; item.Y = sy + oy; }

                item.X = Clamp(item.X, margin, Math.Max(margin, room.Width - item.Length - margin));
                item.Y = Clamp(item.Y, margin, Math.Max(margin, room.Height - item.Width - margin));

                var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
                if (Intersects(vx, vy, vw, vh, lane)) ShiftOutOfLane(item, lane, room, margin);
            }
            else
            {
                TryPlaceAnywhere(item, room, lane, result, 20, margin);
            }
            result.Add(item);
        }

        ResolveOverlaps(result, room, lane, margin);
        return result;
    }

    // Counts how many grid slots fall inside the cross-shaped placement bands.
    private static int CountCrossSlots(int totalCols, int totalRows, int colStart, int bandCols, int rowStart, int bandRows)
    {
        var n = 0;
        for (var r = 0; r < totalRows; r++)
            for (var c = 0; c < totalCols; c++)
                if ((c >= colStart && c < colStart + bandCols) || (r >= rowStart && r < rowStart + bandRows))
                    n++;
        return n;
    }

    /// <summary>
    /// Places furniture along the room walls in rings, leaving the center open.
    /// Tables on left/right walls are rotated 90°; top/bottom walls stay at 0°/180°.
    /// Multiple concentric rings are added if one ring can't hold all tables.
    /// </summary>
    // Places furniture around the room perimeter in one or more wall-hugging rings.
    private static List<StudyRoomFurnitureItemDto> PlacePerimeterLayout(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory)
    {
        const int margin = 30;
        const int wallPad = 8;

        var result = new List<StudyRoomFurnitureItemDto>();
        var lane = GetEntranceLane(room, 20);
        var entranceSide = (room.EntranceSide ?? "bottom").Trim().ToLowerInvariant();
        var count = inventory.Count;
        if (count == 0) return result;

        var items = inventory.Select((f, i) => new StudyRoomFurnitureItemDto
        {
            Id = f.Id, Type = f.Type, Length = f.Length, Width = f.Width,
            TableNumber = i + 1, HasPlug = f.HasPlug,
            Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {i + 1}" : f.Label,
            Rotation = 0,
        }).ToList();

        // Use consistent table size for perimeter spacing
        var tblW = items.Max(it => it.Length);
        var tblH = items.Max(it => it.Width);

        // Compute gaps that fit the room
        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;
        var baseGap = ComputeFittingGap(count, Math.Max(tblW, tblH), Math.Max(tblW, tblH), usableW, usableH);
        var tableGap = Math.Max(5, baseGap);
        var ringSpacing = Math.Max(5, baseGap / 2);

        // Generate slots ring by ring until we have enough
        var allSlots = new List<(int x, int y, int rot)>();
        var ringIndex = 0;
        while (allSlots.Count < count && ringIndex < 5)
        {
            var inset = margin + wallPad + ringIndex * (Math.Max(tblW, tblH) + ringSpacing);
            var innerL = inset;
            var innerT = inset;
            var innerR = room.Width - inset;
            var innerB = room.Height - inset;
            if (innerR - innerL < tblW || innerB - innerT < tblH) break;

            // Top wall (left→right)
            if (entranceSide != "top")
                for (var x = innerL; x + tblW <= innerR; x += tblW + tableGap)
                    allSlots.Add((x, innerT, 0));

            // Right wall (top→bottom), rotated 90°
            if (entranceSide != "right")
                for (var y = innerT + tblW + tableGap; y + tblW <= innerB; y += tblW + tableGap)
                    allSlots.Add((innerR - tblH, y, 90));

            // Bottom wall (right→left)
            if (entranceSide != "bottom")
                for (var x = innerR - tblW; x >= innerL; x -= tblW + tableGap)
                    allSlots.Add((x, innerB - tblH, 180));

            // Left wall (bottom→top), rotated 90°
            if (entranceSide != "left")
                for (var y = innerB - tblW - tableGap; y >= innerT + tblW; y -= tblW + tableGap)
                    allSlots.Add((innerL, y, 90));

            ringIndex++;
        }

        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            if (i < allSlots.Count)
            {
                var (sx, sy, rot) = allSlots[i];
                item.Rotation = NormalizeRotation(rot);

                if (item.Rotation is 90 or 270)
                {
                    // For 90° rotation: visual footprint is (width × length)
                    // Center the stored coords so the visual box lands at (sx, sy)
                    var visCx = sx + item.Width / 2;
                    var visCy = sy + item.Length / 2;
                    item.X = visCx - item.Length / 2;
                    item.Y = visCy - item.Width / 2;
                }
                else
                {
                    item.X = sx;
                    item.Y = sy;
                }

                item.X = Clamp(item.X, margin, Math.Max(margin, room.Width - item.Length - margin));
                item.Y = Clamp(item.Y, margin, Math.Max(margin, room.Height - item.Width - margin));

                var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
                if (Intersects(vx, vy, vw, vh, lane)) ShiftOutOfLane(item, lane, room, margin);
            }
            else
            {
                item.Rotation = GetEntranceAwareRotation(entranceSide, item.Type);
                if (!TryPlaceAnywhere(item, room, lane, result, 20, margin))
                {
                    item.X = Clamp(room.Width / 3, margin, room.Width - item.Length - margin);
                    item.Y = Clamp(room.Height / 3, margin, room.Height - item.Width - margin);
                }
            }
            result.Add(item);
        }

        ResolveOverlaps(result, room, lane, margin);
        return result;
    }

    /// <summary>
    /// Classroom / lecture-hall style: rows pushed toward the bottom half of the room
    /// with a large empty "front" area near the entrance side for a presenter.
    /// Rows are tightly packed with minimal vertical gap.
    /// </summary>
    // Places furniture in a classroom pattern with an open presenter area near the entrance side.
    private static List<StudyRoomFurnitureItemDto> PlaceClassroomLayout(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory)
    {
        const int margin = 30;

        var result = new List<StudyRoomFurnitureItemDto>();
        var lane = GetEntranceLane(room, 20);
        var entranceSide = (room.EntranceSide ?? "bottom").Trim().ToLowerInvariant();
        var count = inventory.Count;
        if (count == 0) return result;

        var items = inventory.Select((f, i) => new StudyRoomFurnitureItemDto
        {
            Id = f.Id, Type = f.Type, Length = f.Length, Width = f.Width,
            TableNumber = i + 1, HasPlug = f.HasPlug,
            Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {i + 1}" : f.Label,
            Rotation = GetEntranceAwareRotation(entranceSide, f.Type),
        }).ToList();

        var maxVisW = 0; var maxVisH = 0;
        foreach (var item in items) { var (vw, vh) = GetEffectiveDimensions(item); maxVisW = Math.Max(maxVisW, vw); maxVisH = Math.Max(maxVisH, vh); }

        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;

        // Reserve ~30% of the room height as the front "stage" area
        var frontGap = Math.Max(80, usableH * 3 / 10);
        var classroomH = usableH - frontGap;

        // Compute gaps that fit the classroom area
        var baseGap = ComputeFittingGap(count, maxVisW, maxVisH, usableW, classroomH);
        var colGap = baseGap;
        var rowGap = Math.Max(5, baseGap * 2 / 3);

        var cols = Math.Max(1, Math.Min(count, usableW / Math.Max(1, maxVisW + colGap)));
        var rows = Math.Max(1, (int)Math.Ceiling((double)count / cols));
        while (rows > 1 && rows * (maxVisH + rowGap) > classroomH && cols < count)
        { cols++; rows = Math.Max(1, (int)Math.Ceiling((double)count / cols)); }

        var gapX = cols > 1 ? Math.Max(colGap, (usableW - cols * maxVisW) / (cols + 1)) : (usableW - maxVisW) / 2;
        var totalGridH = rows * maxVisH + Math.Max(0, rows - 1) * rowGap;

        // Position: entrance side is the "front". Push rows to the far end.
        int startX = margin + gapX, startY;
        switch (entranceSide)
        {
            case "top":
                startY = margin + frontGap + Math.Max(0, (classroomH - totalGridH) / 2);
                break;
            case "left":
            case "right":
                // front gap on the entrance side horizontally — but for simplicity we push rows down
                startY = margin + frontGap + Math.Max(0, (classroomH - totalGridH) / 2);
                break;
            default: // bottom
                startY = margin + Math.Max(0, (classroomH - totalGridH) / 2);
                break;
        }

        var placed = 0;
        for (var r = 0; r < rows && placed < count; r++)
        {
            var rowY = startY + r * (maxVisH + rowGap);
            for (var c = 0; c < cols && placed < count; c++)
            {
                var item = items[placed];
                var (effW, effH) = GetEffectiveDimensions(item);
                var px = (int)(startX + c * (maxVisW + gapX) + (maxVisW - effW) / 2);
                var py = rowY + (maxVisH - effH) / 2;

                if (NormalizeRotation(item.Rotation) is 90 or 270)
                { var cx2 = px + effW / 2; var cy2 = py + effH / 2; item.X = cx2 - item.Length / 2; item.Y = cy2 - item.Width / 2; }
                else { item.X = px; item.Y = py; }

                item.X = Clamp(item.X, margin, Math.Max(margin, room.Width - item.Length - margin));
                item.Y = Clamp(item.Y, margin, Math.Max(margin, room.Height - item.Width - margin));

                var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
                if (Intersects(vx, vy, vw, vh, lane)) ShiftOutOfLane(item, lane, room, margin);

                result.Add(item);
                placed++;
            }
        }

        ResolveOverlaps(result, room, lane, margin);
        return result;
    }

    /// <summary>
    /// Post-process: resolve overlapping items. First tries push-apart with dynamic clearance,
    /// then falls back to a guaranteed grid reflow if overlaps persist.
    /// </summary>
    // Resolves overlaps by pushing furniture apart first, then reflows the grid if needed.
    private static void ResolveOverlaps(List<StudyRoomFurnitureItemDto> items, StudyRoomLayout room, (int x, int y, int w, int h) lane, int margin)
    {
        if (items.Count < 2) return;

        // Compute dynamic clearance based on density
        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;
        var usableArea = (double)usableW * usableH;

        var maxVisW = 0; var maxVisH = 0;
        foreach (var item in items)
        {
            var (vw, vh) = GetEffectiveDimensions(item);
            maxVisW = Math.Max(maxVisW, vw);
            maxVisH = Math.Max(maxVisH, vh);
        }

        // Calculate what clearance can actually fit: (maxVisW + 2*c) * cols = usableW
        var cols = Math.Max(1, (int)Math.Ceiling(Math.Sqrt((double)items.Count * usableW / Math.Max(1, usableH))));
        var rows = Math.Max(1, (int)Math.Ceiling((double)items.Count / cols));
        // Adjust cols/rows to minimize wasted space
        while (cols > 1 && (cols - 1) * rows >= items.Count) cols--;
        while (rows > 1 && cols * (rows - 1) >= items.Count) rows--;

        var availGapX = cols > 0 ? (usableW - cols * maxVisW) / (double)(cols + 1) : 30;
        var availGapY = rows > 0 ? (usableH - rows * maxVisH) / (double)(rows + 1) : 30;
        var clearance = Math.Max(3, Math.Min(30, (int)Math.Min(availGapX * 0.4, availGapY * 0.4)));

        // Phase 1: Push-apart with aggressive full-overlap push
        const int maxIterations = 120;
        for (var iteration = 0; iteration < maxIterations; iteration++)
        {
            var hadOverlap = false;
            for (var i = 0; i < items.Count; i++)
            {
                for (var j = i + 1; j < items.Count; j++)
                {
                    var (ax, ay, aw, ah) = GetVisualBoundsForItem(items[i]);
                    var (bx, by, bw, bh) = GetVisualBoundsForItem(items[j]);

                    if (!IntersectsWithClearance(ax, ay, aw, ah, bx, by, bw, bh, clearance))
                        continue;

                    hadOverlap = true;

                    var overlapX = Math.Min(ax + aw + clearance - bx, bx + bw + clearance - ax);
                    var overlapY = Math.Min(ay + ah + clearance - by, by + bh + clearance - ay);

                    // Push by FULL overlap amount (not half) to separate in one step
                    int pushX, pushY;
                    if (overlapX < overlapY)
                    {
                        pushX = overlapX / 2 + 2;
                        pushY = 0;
                    }
                    else
                    {
                        pushX = 0;
                        pushY = overlapY / 2 + 2;
                    }

                    var aCenterX = ax + aw / 2;
                    var bCenterX = bx + bw / 2;
                    var dirX = aCenterX <= bCenterX ? -1 : 1;
                    var aCenterY = ay + ah / 2;
                    var bCenterY = by + bh / 2;
                    var dirY = aCenterY <= bCenterY ? -1 : 1;

                    items[i].X = Clamp(items[i].X + dirX * pushX, margin, Math.Max(margin, room.Width - items[i].Length - margin));
                    items[i].Y = Clamp(items[i].Y + dirY * pushY, margin, Math.Max(margin, room.Height - items[i].Width - margin));
                    items[j].X = Clamp(items[j].X - dirX * pushX, margin, Math.Max(margin, room.Width - items[j].Length - margin));
                    items[j].Y = Clamp(items[j].Y - dirY * pushY, margin, Math.Max(margin, room.Height - items[j].Width - margin));
                }
            }
            if (!hadOverlap) break;
        }

        // Phase 2: Check if overlaps remain — if so, do a full grid reflow
        var stillOverlapping = false;
        for (var i = 0; i < items.Count && !stillOverlapping; i++)
            for (var j = i + 1; j < items.Count && !stillOverlapping; j++)
            {
                var (ax, ay, aw, ah) = GetVisualBoundsForItem(items[i]);
                var (bx, by, bw, bh) = GetVisualBoundsForItem(items[j]);
                if (IntersectsWithClearance(ax, ay, aw, ah, bx, by, bw, bh, clearance))
                    stillOverlapping = true;
            }

        if (stillOverlapping)
        {
            GridReflow(items, room, lane, margin, clearance);
        }
    }

    /// <summary>
    /// Guaranteed non-overlapping placement: compute an optimal grid and place every item on it.
    /// Respects entrance lane by skipping cells that overlap it.
    /// </summary>
    // Reflows furniture into a guaranteed non-overlapping grid while respecting the entrance lane.
    private static void GridReflow(List<StudyRoomFurnitureItemDto> items, StudyRoomLayout room,
        (int x, int y, int w, int h) lane, int margin, int clearance)
    {
        if (items.Count == 0) return;

        var maxVisW = 0; var maxVisH = 0;
        foreach (var item in items)
        {
            var (vw, vh) = GetEffectiveDimensions(item);
            maxVisW = Math.Max(maxVisW, vw);
            maxVisH = Math.Max(maxVisH, vh);
        }

        var usableW = room.Width - margin * 2;
        var usableH = room.Height - margin * 2;
        var count = items.Count;

        // Binary-search for the smallest gap that fits all items
        var gapLo = 0;
        var gapHi = Math.Max(usableW, usableH);
        var bestGap = 0;

        while (gapLo <= gapHi)
        {
            var mid = (gapLo + gapHi) / 2;
            var cellW = maxVisW + mid;
            var cellH = maxVisH + mid;
            var c = Math.Max(1, usableW / Math.Max(1, cellW));
            var r = (int)Math.Ceiling((double)count / c);
            if (r * cellH <= usableH)
            {
                bestGap = mid;
                gapLo = mid + 1;
            }
            else
            {
                gapHi = mid - 1;
            }
        }

        // Ensure at least minimal clearance
        bestGap = Math.Max(clearance, bestGap);

        var finalCellW = maxVisW + bestGap;
        var finalCellH = maxVisH + bestGap;
        var finalCols = Math.Max(1, usableW / Math.Max(1, finalCellW));
        var finalRows = Math.Max(1, (int)Math.Ceiling((double)count / finalCols));

        // Center the grid
        var totalW = finalCols * finalCellW;
        var totalH = finalRows * finalCellH;
        var startX = margin + Math.Max(0, (usableW - totalW) / 2) + bestGap / 2;
        var startY = margin + Math.Max(0, (usableH - totalH) / 2) + bestGap / 2;

        // Generate all grid slots, skipping entrance lane
        var slots = new List<(int x, int y)>();
        for (var r = 0; r < finalRows; r++)
        {
            for (var c = 0; c < finalCols; c++)
            {
                var sx = startX + c * finalCellW;
                var sy = startY + r * finalCellH;
                // Check if this slot overlaps the entrance lane
                if (Intersects(sx, sy, maxVisW, maxVisH, lane))
                    continue;
                slots.Add((sx, sy));
            }
        }

        // If skipping lane slots reduced count too much, add extra rows
        if (slots.Count < count)
        {
            for (var r = finalRows; slots.Count < count && r < finalRows + 5; r++)
            {
                for (var c = 0; c < finalCols && slots.Count < count; c++)
                {
                    var sx = startX + c * finalCellW;
                    var sy = startY + r * finalCellH;
                    sx = Clamp(sx, margin, Math.Max(margin, room.Width - maxVisW - margin));
                    sy = Clamp(sy, margin, Math.Max(margin, room.Height - maxVisH - margin));
                    if (!Intersects(sx, sy, maxVisW, maxVisH, lane))
                        slots.Add((sx, sy));
                }
            }
        }

        // Place items on grid slots
        for (var i = 0; i < items.Count; i++)
        {
            if (i >= slots.Count) break;
            var item = items[i];
            var (sx, sy) = slots[i];
            var (effW, effH) = GetEffectiveDimensions(item);

            // Center item in cell
            var offsetX = (maxVisW - effW) / 2;
            var offsetY = (maxVisH - effH) / 2;

            if (NormalizeRotation(item.Rotation) is 90 or 270)
            {
                var cx = sx + offsetX + effW / 2;
                var cy = sy + offsetY + effH / 2;
                item.X = cx - item.Length / 2;
                item.Y = cy - item.Width / 2;
            }
            else
            {
                item.X = sx + offsetX;
                item.Y = sy + offsetY;
            }

            item.X = Clamp(item.X, margin, Math.Max(margin, room.Width - item.Length - margin));
            item.Y = Clamp(item.Y, margin, Math.Max(margin, room.Height - item.Width - margin));
        }
    }

    /// <summary>
    /// Snap items to consistent row/column lines so gaps look uniform.
    /// Groups items by approximate Y (rows) and X (columns), then aligns them.
    /// </summary>
    // Snaps items to consistent row and column lines so the gaps look uniform.
    private static void EqualizeGaps(List<StudyRoomFurnitureItemDto> items, StudyRoomLayout room)
    {
        if (items.Count < 2) return;

        const int snapThreshold = 35; // items within this Y-distance are in the same row
        const int margin = 30;

        // Group into rows by visual Y center
        var withBounds = items.Select(item =>
        {
            var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
            return new { item, vx, vy, vw, vh, cy = vy + vh / 2, cx = vx + vw / 2 };
        }).OrderBy(a => a.cy).ToList();

        // Identify rows: cluster by Y center
        var rows = new List<List<int>>(); // indices into withBounds
        var visited = new HashSet<int>();
        for (var i = 0; i < withBounds.Count; i++)
        {
            if (visited.Contains(i)) continue;
            var row = new List<int> { i };
            visited.Add(i);
            for (var j = i + 1; j < withBounds.Count; j++)
            {
                if (visited.Contains(j)) continue;
                if (Math.Abs(withBounds[j].cy - withBounds[i].cy) <= snapThreshold)
                {
                    row.Add(j);
                    visited.Add(j);
                }
            }
            rows.Add(row);
        }

        // For each row, align all items to the same Y and equalize X spacing
        foreach (var rowIndices in rows)
        {
            if (rowIndices.Count < 1) continue;

            // Snap all items in this row to the median visual Y
            var medianY = rowIndices
                .Select(idx => withBounds[idx].vy)
                .OrderBy(v => v)
                .ElementAt(rowIndices.Count / 2);

            foreach (var idx in rowIndices)
            {
                var item = withBounds[idx].item;
                var (_, vy, _, _) = GetVisualBoundsForItem(item);
                var yDelta = medianY - vy;
                if (NormalizeRotation(item.Rotation) is 90 or 270)
                {
                    var visCy = item.Y + item.Width / 2;
                    item.Y = Clamp(item.Y + yDelta, margin, Math.Max(margin, room.Height - item.Width - margin));
                }
                else
                {
                    item.Y = Clamp(item.Y + yDelta, margin, Math.Max(margin, room.Height - item.Width - margin));
                }
            }

            // Equalize horizontal spacing within the row
            if (rowIndices.Count < 2) continue;

            var sorted = rowIndices.OrderBy(idx => withBounds[idx].vx).ToList();
            var totalItemsW = sorted.Sum(idx => withBounds[idx].vw);
            var rowLeft = sorted.Min(idx => withBounds[idx].vx);
            var rowRight = sorted.Max(idx => withBounds[idx].vx + withBounds[idx].vw);
            var totalSpan = rowRight - rowLeft;
            var totalGaps = totalSpan - totalItemsW;
            var gapCount = sorted.Count - 1;
            if (gapCount <= 0) continue;
            var uniformHGap = Math.Max(5, totalGaps / gapCount);

            // Re-position: start from leftmost item, space evenly
            var currentX = rowLeft;
            foreach (var idx in sorted)
            {
                var item = withBounds[idx].item;
                var (vx, vy, vw, vh) = GetVisualBoundsForItem(item);
                var xDelta = currentX - vx;
                item.X = Clamp(item.X + xDelta, margin, Math.Max(margin, room.Width - item.Length - margin));
                currentX += vw + uniformHGap;
            }
        }

        // Equalize vertical spacing between rows
        if (rows.Count >= 2)
        {
            var rowMedianYs = rows.Select(rowIndices =>
            {
                var minVy = rowIndices.Min(idx => withBounds[idx].vy);
                var maxVyBottom = rowIndices.Max(idx => withBounds[idx].vy + withBounds[idx].vh);
                return new { top = minVy, bottom = maxVyBottom, height = maxVyBottom - minVy, indices = rowIndices };
            }).OrderBy(r => r.top).ToList();

            var totalRowsH = rowMedianYs.Sum(r => r.height);
            var topOfFirst = rowMedianYs.First().top;
            var bottomOfLast = rowMedianYs.Last().bottom;
            var totalVSpan = bottomOfLast - topOfFirst;
            var totalVGaps = totalVSpan - totalRowsH;
            var vGapCount = rowMedianYs.Count - 1;
            if (vGapCount > 0)
            {
                var uniformVGap = Math.Max(5, totalVGaps / vGapCount);
                var currentRowY = topOfFirst;
                for (var ri = 0; ri < rowMedianYs.Count; ri++)
                {
                    var rowTop = rowMedianYs[ri].top;
                    var yShift = currentRowY - rowTop;
                    foreach (var idx in rowMedianYs[ri].indices)
                    {
                        var item = withBounds[idx].item;
                        item.Y = Clamp(item.Y + yShift, margin, Math.Max(margin, room.Height - item.Width - margin));
                    }
                    currentRowY += rowMedianYs[ri].height + uniformVGap;
                }
            }
        }
    }

    /// <summary>
    /// Scans the entire room in a grid pattern looking for any non-overlapping position.
    /// </summary>
    // Scans the room for a free placement spot when a template cell is blocked or crowded.
    private static bool TryPlaceAnywhere(
        StudyRoomFurnitureItemDto item,
        StudyRoomLayout room,
        (int x, int y, int w, int h) lane,
        List<StudyRoomFurnitureItemDto> placed,
        int clearance,
        int margin)
    {
        var (effW, effH) = GetEffectiveDimensions(item);
        var scanStep = Math.Max(20, Math.Min(effW, effH) / 2);

        for (var sy = margin; sy + item.Width + margin <= room.Height; sy += scanStep)
        {
            for (var sx = margin; sx + item.Length + margin <= room.Width; sx += scanStep)
            {
                var (vx, vy, vw, vh) = GetVisualBounds(sx, sy, item.Length, item.Width, item.Rotation);
                if (vx < margin || vy < margin || vx + vw > room.Width - margin || vy + vh > room.Height - margin)
                    continue;
                if (Intersects(vx, vy, vw, vh, lane))
                    continue;

                var overlaps = false;
                foreach (var other in placed)
                {
                    var (ovx, ovy, ovw, ovh) = GetVisualBoundsForItem(other);
                    if (IntersectsWithClearance(vx, vy, vw, vh, ovx, ovy, ovw, ovh, clearance))
                    {
                        overlaps = true;
                        break;
                    }
                }
                if (overlaps) continue;

                item.X = sx;
                item.Y = sy;
                return true;
            }
        }
        return false;
    }

    // Orders candidate slots so the layout fills the most spread-out positions first.
    private static List<(int x, int y)> OrderSlotsByCoverage(List<(int x, int y)> source)
    {
        if (source.Count <= 2)
        {
            return source;
        }

        var remaining = new List<(int x, int y)>(source);
        var ordered = new List<(int x, int y)>
        {
            remaining[0]
        };
        remaining.RemoveAt(0);

        while (remaining.Count > 0)
        {
            var bestIndex = 0;
            var bestMinDistance = double.MinValue;

            for (var index = 0; index < remaining.Count; index++)
            {
                var candidate = remaining[index];
                var minDistance = ordered.Min(existing => Distance(candidate.x, candidate.y, existing.x, existing.y));
                if (minDistance > bestMinDistance)
                {
                    bestMinDistance = minDistance;
                    bestIndex = index;
                }
            }

            ordered.Add(remaining[bestIndex]);
            remaining.RemoveAt(bestIndex);
        }

        return ordered;
    }

    // Returns the effective width/height after rotation is applied to a furniture item.
    private static (int effW, int effH) GetEffectiveDimensions(StudyRoomFurnitureItemDto item)
    {
        // When rotated 90 or 270, the visual bounding box swaps width/height
        var rotation = NormalizeRotation(item.Rotation);
        return rotation is 90 or 270 ? (item.Width, item.Length) : (item.Length, item.Width);
    }

    /// <summary>
    /// Returns the VISUAL bounding box (left, top, width, height) after SVG rotation around center.
    /// Frontend does: translate(x,y) rotate(r, w/2, h/2) — so the center stays at (x+L/2, y+W/2)
    /// but the visual footprint changes with rotation.
    /// </summary>
    // Computes the visual bounds for a table after rotation so overlap checks use what the user sees.
    private static (int vx, int vy, int vw, int vh) GetVisualBounds(int x, int y, int length, int width, int rotation)
    {
        if (NormalizeRotation(rotation) is 90 or 270)
        {
            var cx = x + length / 2;
            var cy = y + width / 2;
            return (cx - width / 2, cy - length / 2, width, length);
        }
        return (x, y, length, width);
    }

    private static (int vx, int vy, int vw, int vh) GetVisualBoundsForItem(StudyRoomFurnitureItemDto item)
    {
        return GetVisualBounds(item.X, item.Y, item.Length, item.Width, item.Rotation);
    }

    // Tries nearby placements around a target point until one fits without overlaps.
    private static bool TryPlaceFurniture(
        StudyRoomFurnitureItemDto item,
        int centerX,
        int centerY,
        StudyRoomLayout room,
        (int x, int y, int w, int h) lane,
        List<StudyRoomFurnitureItemDto> placed,
        int clearance,
        int xSpacing,
        int ySpacing)
    {
        var (effW, effH) = GetEffectiveDimensions(item);
        var offsets = new List<(int x, int y)> { (0, 0) };
        var spreadX = Math.Max(30, xSpacing);
        var spreadY = Math.Max(30, ySpacing);

        // Expand search to 8 rings for more placement options
        for (var ring = 1; ring <= 8; ring++)
        {
            for (var dx = -ring; dx <= ring; dx++)
            {
                for (var dy = -ring; dy <= ring; dy++)
                {
                    if (Math.Abs(dx) == ring || Math.Abs(dy) == ring) // Only outer ring
                    {
                        offsets.Add((dx * spreadX, dy * spreadY));
                    }
                }
            }
        }

        const int margin = 25;
        foreach (var offset in offsets)
        {
            // Calculate stored (x,y) position — the top-left of the foreignObject
            var x = Clamp(centerX - item.Length / 2 + offset.x, margin, Math.Max(margin, room.Width - item.Length - margin));
            var y = Clamp(centerY - item.Width / 2 + offset.y, margin, Math.Max(margin, room.Height - item.Width - margin));

            // Get the visual bounding box (accounting for rotation)
            var (vx, vy, vw, vh) = GetVisualBounds(x, y, item.Length, item.Width, item.Rotation);

            // Check visual bounds are within room
            if (vx < margin || vy < margin || vx + vw > room.Width - margin || vy + vh > room.Height - margin)
            {
                continue;
            }

            // Check visual bounds don't overlap entrance lane
            if (Intersects(vx, vy, vw, vh, lane))
            {
                continue;
            }

            // Check visual bounds don't overlap any placed item's visual bounds
            var overlaps = false;
            foreach (var other in placed)
            {
                var (ovx, ovy, ovw, ovh) = GetVisualBoundsForItem(other);
                if (IntersectsWithClearance(vx, vy, vw, vh, ovx, ovy, ovw, ovh, clearance))
                {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            item.X = x;
            item.Y = y;
            return true;
        }

        return false;
    }

    // Chooses a rotation that matches the entrance side and table type.
    private static int GetEntranceAwareRotation(string entranceSide, string tableType)
    {
        var side = (entranceSide ?? "bottom").Trim().ToLowerInvariant();
        var type = (tableType ?? string.Empty).Trim().ToLowerInvariant();

        if (type == "one-side-2chair")
        {
            return side switch
            {
                "top" => 180,
                "right" => 270,
                "left" => 90,
                _ => 0
            };
        }

        return side is "left" or "right" ? 90 : 0;
    }

    // Nudges a table out of the entrance lane instead of discarding the template.
    private static void ShiftOutOfLane(StudyRoomFurnitureItemDto item, (int x, int y, int w, int h) lane, StudyRoomLayout room, int margin)
    {
        var moveX = lane.w > lane.h ? 0 : (item.X < room.Width / 2 ? -1 : 1) * (lane.w / 2 + 16);
        var moveY = lane.w > lane.h ? (item.Y < room.Height / 2 ? -1 : 1) * (lane.h / 2 + 16) : 0;
        item.X = Clamp(item.X + moveX, margin, Math.Max(margin, room.Width - item.Length - margin));
        item.Y = Clamp(item.Y + moveY, margin, Math.Max(margin, room.Height - item.Width - margin));
    }

    // Gives larger table types a higher priority when building fallback templates.
    private static int GetTablePriority(string type)
    {
        return (type ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "double-side-3chair" => 3,
            "double-side-2chair" => 2,
            "one-side-2chair" => 1,
            _ => 0
        };
    }

    // Verifies that the generated furniture inventory still matches the requested counts.
    private static bool MatchesInventory(List<StudyRoomFurnitureItemDto> expected, List<StudyRoomFurnitureItemDto> actual)
    {
        if (expected.Count != actual.Count)
        {
            return false;
        }

        var expectedCounts = expected
            .GroupBy(item => (item.Type ?? string.Empty).Trim().ToLowerInvariant())
            .ToDictionary(group => group.Key, group => group.Count());
        var actualCounts = actual
            .GroupBy(item => (item.Type ?? string.Empty).Trim().ToLowerInvariant())
            .ToDictionary(group => group.Key, group => group.Count());

        return expectedCounts.Count == actualCounts.Count
               && expectedCounts.All(entry => actualCounts.TryGetValue(entry.Key, out var count) && count == entry.Value);
    }

    // Defines the entrance walkway that should stay clear in all layouts.
    private static (int x, int y, int w, int h) GetEntranceLane(StudyRoomLayout room, int padding)
    {
        var side = (room.EntranceSide ?? "bottom").Trim().ToLowerInvariant();
        var laneWidth = Math.Max(60, room.Width / 7);
        var laneHeight = Math.Max(60, room.Height / 7);
        var laneDepth = Math.Max(80, Math.Min(room.Height / 3, 150));
        var laneDepthH = Math.Max(80, Math.Min(room.Width / 3, 150));

        return side switch
        {
            "top" => (room.Width / 2 - laneWidth / 2, 0, laneWidth, laneDepth + padding),
            "bottom" => (room.Width / 2 - laneWidth / 2, room.Height - laneDepth - padding, laneWidth, laneDepth + padding),
            "left" => (0, room.Height / 2 - laneHeight / 2, laneDepthH + padding, laneHeight),
            "right" => (room.Width - laneDepthH - padding, room.Height / 2 - laneHeight / 2, laneDepthH + padding, laneHeight),
            _ => (room.Width / 2 - laneWidth / 2, room.Height - laneDepth - padding, laneWidth, laneDepth + padding)
        };
    }

    // Standard axis-aligned rectangle intersection test.
    private static bool Intersects(int x, int y, int w, int h, (int x, int y, int w, int h) rect)
    {
        return x < rect.x + rect.w && x + w > rect.x && y < rect.y + rect.h && y + h > rect.y;
    }

    // Intersection test with extra clearance so adjacent furniture keeps visible spacing.
    private static bool IntersectsWithClearance(int x1, int y1, int w1, int h1, int x2, int y2, int w2, int h2, int clearance)
    {
        // Use effective dimensions (rotation handled via caller if needed)
        return x1 - clearance < x2 + w2
               && x1 + w1 + clearance > x2
               && y1 - clearance < y2 + h2
               && y1 + h1 + clearance > y2;
    }

    // Measures how far a slot is from the room center, used to spread layouts outward.
    private static double DistanceFromCenter(int x, int y, int roomWidth, int roomHeight)
    {
        var dx = x - roomWidth / 2.0;
        var dy = y - roomHeight / 2.0;
        return Math.Sqrt(dx * dx + dy * dy);
    }

    // Standard Euclidean distance helper used when ranking candidate slots.
    private static double Distance(int x1, int y1, int x2, int y2)
    {
        var dx = x1 - x2;
        var dy = y1 - y2;
        return Math.Sqrt((dx * dx) + (dy * dy));
    }

    // Normalizes arbitrary rotation values to the nearest 0/90/180/270 degree bucket.
    private static int NormalizeRotation(int value)
    {
        var normalized = ((value % 360) + 360) % 360;
        return normalized switch
        {
            < 45 => 0,
            < 135 => 90,
            < 225 => 180,
            < 315 => 270,
            _ => 0
        };
    }

    /// <summary>
    /// Binary-searches for the largest uniform gap that still fits all items in a grid within the usable area.
    /// Returns at least 5px gap.
    /// </summary>
    // Finds the largest uniform gap that still fits the current inventory in the room.
    private static int ComputeFittingGap(int count, int maxVisW, int maxVisH, int usableW, int usableH)
    {
        if (count <= 0) return 30;
        var lo = 5;
        var hi = Math.Max(usableW, usableH);
        var best = lo;

        while (lo <= hi)
        {
            var mid = (lo + hi) / 2;
            var cellW = maxVisW + mid;
            var cellH = maxVisH + mid;
            var cols = Math.Max(1, usableW / Math.Max(1, cellW));
            var rows = (int)Math.Ceiling((double)count / cols);
            if (cols >= count)
            {
                // Single row
                if (cellW * count <= usableW + mid && cellH <= usableH)
                {
                    best = mid;
                    lo = mid + 1;
                }
                else
                {
                    hi = mid - 1;
                }
            }
            else if (rows * cellH <= usableH)
            {
                best = mid;
                lo = mid + 1;
            }
            else
            {
                hi = mid - 1;
            }
        }

        return Math.Max(5, best);
    }

    // Clamps a numeric value to an inclusive range.
    private static int Clamp(int value, int min, int max)
    {
        if (max < min)
        {
            return min;
        }

        return Math.Min(Math.Max(value, min), max);
    }

    // Returns the default dimensions for a supported furniture type.
    private static (int length, int width) GetDefaultSize(string type)
    {
        return type switch
        {
            "one-side-2chair" => (90, 60),
            "double-side-2chair" => (90, 80),
            "double-side-3chair" => (120, 80),
            _ => (90, 60)
        };
    }
}
