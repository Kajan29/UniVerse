// TODO: Implement StudentService
using UniVerse.Api.DTOs.Student;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Academic;

public class StudentService : IStudentService
{
    // TODO: Inject repositories

    public async Task<ServiceResult<List<StudentDto>>> GetAllStudentsAsync()
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<StudentDto>> GetStudentByIdAsync(int id)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<StudentDto>> CreateStudentAsync(CreateStudentDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult<StudentDto>> UpdateStudentAsync(int id, UpdateStudentDto dto)
    {
        throw new NotImplementedException();
    }

    public async Task<ServiceResult> DeleteStudentAsync(int id)
    {
        throw new NotImplementedException();
    }
}
