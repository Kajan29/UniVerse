// TODO: Implement Navbar component
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav style={{ background: '#4a90d9', padding: '10px 20px', color: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" style={{ color: 'white', textDecoration: 'none', fontSize: '24px' }}>
          UniVerse
        </Link>
        <div style={{ display: 'flex', gap: '15px' }}>
          <Link to="/students" style={{ color: 'white', textDecoration: 'none' }}>Students</Link>
          <Link to="/faculty" style={{ color: 'white', textDecoration: 'none' }}>Faculty</Link>
          <Link to="/courses" style={{ color: 'white', textDecoration: 'none' }}>Courses</Link>
          <Link to="/library" style={{ color: 'white', textDecoration: 'none' }}>Library</Link>
          {user && (
            <button onClick={logout} style={{ background: 'transparent', border: '1px solid white', color: 'white', padding: '5px 10px', cursor: 'pointer' }}>
              Logout
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
