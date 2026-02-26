using UniVerse.Api.DTOs.Admin;

namespace UniVerse.Api.Services.Auth;

public interface IExcelImportService
{
    Task<BulkImportResultDto> ImportStudentsFromExcelAsync(IFormFile file);
    Task<BulkImportResultDto> ImportStudentsFromCsvAsync(IFormFile file);
    Task<BulkImportResultDto> ImportStudentsFromFileAsync(IFormFile file);
    List<StudentImportDto> ReadExcelFile(Stream fileStream);
    List<StudentImportDto> ReadCsvFile(Stream fileStream);
}
