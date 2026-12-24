import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export function Header() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="Saraha home">
          <span className="brand-mark" aria-hidden="true">
            س
          </span>
          saraha
        </Link>

        <nav className="nav" aria-label="Main">
          <NavLink className="nav-link" to="/" end>
            Home
          </NavLink>
          {user ? (
            <>
              <NavLink className="nav-link" to="/inbox">
                Inbox
              </NavLink>
              <NavLink className="nav-link" to={`/u/${user._id}`}>
                My link
              </NavLink>
              <button
                type="button"
                className="nav-link"
                onClick={() => {
                  signOut();
                  navigate('/');
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink className="nav-link" to="/login">
                Sign in
              </NavLink>
              <NavLink className="button button-primary" to="/signup" style={{ padding: '9px 16px' }}>
                Get your link
              </NavLink>
            </>
          )}
        </nav>
      </div>
      {loading && <span className="sr-only">Loading session</span>}
    </header>
  );
}

export default Header;
