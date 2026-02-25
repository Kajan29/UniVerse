// TODO: Implement Dashboard page
import { useAuth } from '../context/AuthContext';

function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="container">
      <h1>Dashboard</h1>
      <p>Welcome to UniVerse University Management System</p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginTop: '20px' }}>
        <div className="card">
          <h3>Students</h3>
          <p>Manage student records</p>
        </div>
        <div className="card">
          <h3>Faculty</h3>
          <p>Manage faculty members</p>
        </div>
        <div className="card">
          <h3>Courses</h3>
          <p>View and manage courses</p>
        </div>
        <div className="card">
          <h3>Attendance</h3>
          <p>Track attendance records</p>
        </div>
        <div className="card">
          <h3>Grades</h3>
          <p>Manage grades and assessments</p>
        </div>
        <div className="card">
          <h3>Library</h3>
          <p>Library management</p>
        </div>
        <div className="card">
          <h3>Fees</h3>
          <p>Fee and payment management</p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
