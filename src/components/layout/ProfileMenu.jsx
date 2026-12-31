import { useNavigate } from 'react-router';
import Dropdown, { MenuItem } from '../ui/Dropdown';

export default function ProfileMenu() {
    const navigate = useNavigate();
    return (
        <Dropdown width={200} trigger={({ open, toggle }) => (
            <button type="button" className="btn-icon" aria-label="Profil utilisateur" title="Profil utilisateur" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
                <span className="avatar"><i className="bi bi-person" aria-hidden="true" /></span>
            </button>
        )}>
            {(close) => (
                <MenuItem icon="info-circle" onClick={() => { close(); navigate('/infos'); }}>Infos</MenuItem>
            )}
        </Dropdown>
    );
}
