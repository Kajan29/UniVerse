using UniVerse.Api.DTOs.Admin;

namespace UniVerse.Api.Services.Auth;

public interface IExcelImportService
{
    Task<BulkImportResultDto> ImportStudentsFromExcelAsync(IFormFile file);
    List<StudentImportDto> ReadExcelFile(Stream fileStream);
}
