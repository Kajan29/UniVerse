// TODO: Implement IStudentService interface
using UniVerse.Api.DTOs.Student;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public interface IStudentService
{
    Task<ServiceResult<List<StudentDto>>> GetAllStudentsAsync();
    Task<ServiceResult<StudentDto>> GetStudentByIdAsync(int id);
    Task<ServiceResult<StudentDto>> CreateStudentAsync(CreateStudentDto dto);
    Task<ServiceResult<StudentDto>> UpdateStudentAsync(int id, UpdateStudentDto dto);
    Task<ServiceResult> DeleteStudentAsync(int id);
}
