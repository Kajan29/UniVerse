using ClosedXML.Excel;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Email;
using System.Text;

namespace UniVerse.Api.Services.Auth;

public class ExcelImportService : IExcelImportService
{
    private readonly UserRepository _userRepository;
    private readonly IEmailService _emailService;
    private readonly IEmailValidationService _emailValidationService;
    private readonly ILogger<ExcelImportService> _logger;

    public ExcelImportService(
        UserRepository userRepository,
        IEmailService emailService,
        IEmailValidationService emailValidationService,
        ILogger<ExcelImportService> logger)
    {
        _userRepository = userRepository;
        _emailService = emailService;
        _emailValidationService = emailValidationService;
        _logger = logger;
    }

    /// <summary>
    /// Auto-detect file type and import students from Excel or CSV
    /// </summary>
    public async Task<BulkImportResultDto> ImportStudentsFromFileAsync(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName).ToLower();
        
        return extension switch
        {
            ".csv" => await ImportStudentsFromCsvAsync(file),
            ".xlsx" or ".xls" => await ImportStudentsFromExcelAsync(file),
            _ => new BulkImportResultDto 
            { 
                Errors = new List<string> { "Unsupported file format. Please use .xlsx, .xls, or .csv files." } 
            }
        };
    }

    /// <summary>
    /// Import students from CSV file
    /// </summary>
    public async Task<BulkImportResultDto> ImportStudentsFromCsvAsync(IFormFile file)
    {
        var result = new BulkImportResultDto();

        try
        {
            using var stream = file.OpenReadStream();
            var students = ReadCsvFile(stream);
            result.TotalRecords = students.Count;

            await ProcessStudentImport(students, result);
        }
        catch (Exception ex)
        {
            _logger.LogError("Error reading CSV file: {Message}", ex.Message);
            result.Errors.Add($"Failed to read CSV file: {ex.Message}");
        }

        return result;
    }

    public async Task<BulkImportResultDto> ImportStudentsFromExcelAsync(IFormFile file)
    {
        var result = new BulkImportResultDto();

        try
        {
            using var stream = file.OpenReadStream();
            var students = ReadExcelFile(stream);
            result.TotalRecords = students.Count;

            await ProcessStudentImport(students, result);
        }
        catch (Exception ex)
        {
            _logger.LogError("Error reading Excel file: {Message}", ex.Message);
            result.Errors.Add($"Failed to read Excel file: {ex.Message}");
        }

        return result;
    }

    /// <summary>
    /// Shared method to process student import from any source
    /// </summary>
    private async Task ProcessStudentImport(List<StudentImportDto> students, BulkImportResultDto result)
    {
        foreach (var student in students)
        {
            try
            {
                // Validate student data
                if (string.IsNullOrWhiteSpace(student.Email) ||
                    string.IsNullOrWhiteSpace(student.FirstName) ||
                    string.IsNullOrWhiteSpace(student.LastName))
                {
                    result.FailedCount++;
                    result.Errors.Add($"Row: Missing required fields (Email, FirstName, LastName) for {student.Email ?? "unknown"}");
                    continue;
                }

                // Normalize email for consistency
                var normalizedEmail = student.Email.Trim().ToLowerInvariant();

                // Validate real email
                var (isValidEmail, emailMessage) = await _emailValidationService.ValidateRealEmailAsync(normalizedEmail);
                if (!isValidEmail)
                {
                    result.FailedCount++;
                    result.Errors.Add($"{normalizedEmail}: {emailMessage}");
                    continue;
                }

                // Check if user already exists in either User or Admin table
                if (await _userRepository.EmailExistsGloballyAsync(normalizedEmail))
                {
                    result.FailedCount++;
                    result.Errors.Add($"Account already exists: {normalizedEmail}");
                    continue;
                }

                // Generate secure random password
                var password = GenerateSecurePassword();
                var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

                // Generate username from normalized email
                var username = normalizedEmail.Split('@')[0];
                if (await _userRepository.UsernameExistsAsync(username))
                {
                    username = $"{username}{new Random().Next(100, 999)}";
                }

                // Auto-generate student ID if not provided
                var studentId = !string.IsNullOrWhiteSpace(student.StudentId) 
                    ? student.StudentId 
                    : $"STU{DateTime.UtcNow:yyyyMMdd}{new Random().Next(1000, 9999)}";

                // Create student user
                var role = !string.IsNullOrWhiteSpace(student.Role) && UserRoles.IsValidRole(student.Role) 
                    ? student.Role 
                    : UserRoles.NormalStudent;
                    
                var user = new User
                {
                    StudentId = studentId,
                    Email = normalizedEmail,
                    Username = username,
                    PasswordHash = passwordHash,
                    FirstName = student.FirstName,
                    LastName = student.LastName,
                    PhoneNumber = student.PhoneNumber,
                    Department = student.Department,
                    Role = role,
                    ClubPosition = role == UserRoles.NormalStudent ? ClubPositions.None : ClubPositions.Member,
                    EmailVerified = true, // Auto-verified for admin-created accounts
                    EmailVerifiedAt = DateTime.UtcNow,
                    ApprovalStatus = "approved",
                    IsFirstLogin = true,
                    MustChangePassword = true,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };

                await _userRepository.CreateAsync(user);

                // Send credentials via email
                bool emailSent = false;
                try
                {
                    await _emailService.SendCredentialsEmailAsync(
                        student.Email,
                        student.FirstName,
                        username,
                        password,
                        user.Role);
                    emailSent = true;
                }
                catch (Exception emailEx)
                {
                    _logger.LogError("Failed to send email to {Email}: {Message}", student.Email, emailEx.Message);
                }

                result.SuccessCount++;
                result.ImportedUsers.Add(new ImportedUserDto
                {
                    StudentId = studentId,
                    FullName = $"{student.FirstName} {student.LastName}",
                    Email = student.Email,
                    Username = username,
                    GeneratedPassword = password,
                    EmailSent = emailSent
                });
            }
            catch (Exception ex)
            {
                result.FailedCount++;
                result.Errors.Add($"Error processing {student.Email}: {ex.Message}");
                _logger.LogError("Error importing student {Email}: {Message}", student.Email, ex.Message);
            }
        }
    }

    public List<StudentImportDto> ReadExcelFile(Stream fileStream)
    {
        var students = new List<StudentImportDto>();

        using (var workbook = new XLWorkbook(fileStream))
        {
            var worksheet = workbook.Worksheet(1);
            var rows = worksheet.RangeUsed().RowsUsed().Skip(1); // Skip header row

            foreach (var row in rows)
            {
                var student = new StudentImportDto
                {
                    StudentId = row.Cell(1).GetString().Trim(),
                    FirstName = row.Cell(2).GetString().Trim(),
                    LastName = row.Cell(3).GetString().Trim(),
                    Email = row.Cell(4).GetString().Trim(),
                    PhoneNumber = row.Cell(5).GetString().Trim(),
                    Department = row.Cell(6).GetString().Trim(),
                    Role = row.Cell(7).GetString().Trim()
                };

                if (!string.IsNullOrWhiteSpace(student.Email))
                {
                    students.Add(student);
                }
            }
        }

        return students;
    }

    /// <summary>
    /// Read students from CSV file
    /// Format: StudentId,FirstName,LastName,Email,PhoneNumber,Department,Role
    /// </summary>
    public List<StudentImportDto> ReadCsvFile(Stream fileStream)
    {
        var students = new List<StudentImportDto>();

        using var reader = new StreamReader(fileStream, Encoding.UTF8);
        
        // Skip header row
        var header = reader.ReadLine();
        if (header == null) return students;

        while (!reader.EndOfStream)
        {
            var line = reader.ReadLine();
            if (string.IsNullOrWhiteSpace(line)) continue;

            var values = ParseCsvLine(line);
            if (values.Length < 4) continue; // At minimum: StudentId, FirstName, LastName, Email

            var student = new StudentImportDto
            {
                StudentId = values.Length > 0 ? values[0].Trim() : "",
                FirstName = values.Length > 1 ? values[1].Trim() : "",
                LastName = values.Length > 2 ? values[2].Trim() : "",
                Email = values.Length > 3 ? values[3].Trim() : "",
                PhoneNumber = values.Length > 4 ? values[4].Trim() : "",
                Department = values.Length > 5 ? values[5].Trim() : "",
                Role = values.Length > 6 ? values[6].Trim() : ""
            };

            if (!string.IsNullOrWhiteSpace(student.Email))
            {
                students.Add(student);
            }
        }

        return students;
    }

    /// <summary>
    /// Parse CSV line handling quoted values with commas
    /// </summary>
    private static string[] ParseCsvLine(string line)
    {
        var result = new List<string>();
        var current = new StringBuilder();
        bool inQuotes = false;

        for (int i = 0; i < line.Length; i++)
        {
            char c = line[i];

            if (c == '"')
            {
                inQuotes = !inQuotes;
            }
            else if (c == ',' && !inQuotes)
            {
                result.Add(current.ToString());
                current.Clear();
            }
            else
            {
                current.Append(c);
            }
        }

        result.Add(current.ToString());
        return result.ToArray();
    }

    private static string GenerateSecurePassword()
    {
        const string upperCase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const string lowerCase = "abcdefghijklmnopqrstuvwxyz";
        const string digits = "0123456789";
        const string specialChars = "@#$%^&*";

        var random = new Random();
        var password = new char[12];

        password[0] = upperCase[random.Next(upperCase.Length)];
        password[1] = lowerCase[random.Next(lowerCase.Length)];
        password[2] = digits[random.Next(digits.Length)];
        password[3] = specialChars[random.Next(specialChars.Length)];

        var allChars = upperCase + lowerCase + digits + specialChars;
        for (int i = 4; i < password.Length; i++)
        {
            password[i] = allChars[random.Next(allChars.Length)];
        }

        return new string(password.OrderBy(x => random.Next()).ToArray());
    }
}
