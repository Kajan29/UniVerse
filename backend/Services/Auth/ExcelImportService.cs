using ClosedXML.Excel;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Repositories.Auth;
using UniVerse.Api.Services.Email;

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

    public async Task<BulkImportResultDto> ImportStudentsFromExcelAsync(IFormFile file)
    {
        var result = new BulkImportResultDto();

        try
        {
            using var stream = file.OpenReadStream();
            var students = ReadExcelFile(stream);
            result.TotalRecords = students.Count;

            foreach (var student in students)
            {
                try
                {
                    // Validate student data
                    if (string.IsNullOrWhiteSpace(student.Email) ||
                        string.IsNullOrWhiteSpace(student.FirstName) ||
                        string.IsNullOrWhiteSpace(student.LastName) ||
                        string.IsNullOrWhiteSpace(student.StudentId))
                    {
                        result.FailedCount++;
                        result.Errors.Add($"Row: Missing required fields for {student.Email}");
                        continue;
                    }

                    // Validate real email
                    var (isValidEmail, emailMessage) = await _emailValidationService.ValidateRealEmailAsync(student.Email);
                    if (!isValidEmail)
                    {
                        result.FailedCount++;
                        result.Errors.Add($"{student.Email}: {emailMessage}");
                        continue;
                    }

                    // Check if user already exists
                    if (await _userRepository.EmailExistsAsync(student.Email))
                    {
                        result.FailedCount++;
                        result.Errors.Add($"User already exists: {student.Email}");
                        continue;
                    }

                    // Generate secure random password
                    var password = GenerateSecurePassword();
                    var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

                    // Generate username from email
                    var username = student.Email.Split('@')[0];
                    if (await _userRepository.UsernameExistsAsync(username))
                    {
                        username = $"{username}{new Random().Next(100, 999)}";
                    }

                    // Create student user
                    var user = new User
                    {
                        StudentId = student.StudentId,
                        Email = student.Email,
                        Username = username,
                        PasswordHash = passwordHash,
                        FirstName = student.FirstName,
                        LastName = student.LastName,
                        PhoneNumber = student.PhoneNumber,
                        Department = student.Department,
                        Role = student.Role ?? UserRoles.NormalStudent,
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
                            "Student");
                        emailSent = true;
                    }
                    catch (Exception emailEx)
                    {
                        _logger.LogError("Failed to send email to {Email}: {Message}", student.Email, emailEx.Message);
                    }

                    result.SuccessCount++;
                    result.ImportedUsers.Add(new ImportedUserDto
                    {
                        StudentId = student.StudentId,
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
        catch (Exception ex)
        {
            _logger.LogError("Error reading Excel file: {Message}", ex.Message);
            result.Errors.Add($"Failed to read Excel file: {ex.Message}");
        }

        return result;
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
