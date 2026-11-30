import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Roster from './Roster';
import CoachHours from './CoachHours';
import Heatmap from './Heatmap';
import Pairings from './Pairings';
import Saved from './Saved';
import Reset from './Reset';
import Settings from './Settings';

export default function AdminHome() {
  return (
    <div className="page">
      <nav className="tabs">
        <NavLink to="roster">Roster</NavLink>
        <NavLink to="coach">Coach hours</NavLink>
        <NavLink to="heatmap">Heatmap</NavLink>
        <NavLink to="pairings">Pairings</NavLink>
        <NavLink to="saved">Saved results</NavLink>
        <NavLink to="reset">New semester</NavLink>
        <NavLink to="settings">Google Sheet Settings</NavLink>
      </nav>
      <Routes>
        <Route index element={<Navigate to="roster" replace />} />
        <Route path="roster" element={<Roster />} />
        <Route path="coach" element={<CoachHours />} />
        <Route path="heatmap" element={<Heatmap />} />
        <Route path="pairings" element={<Pairings />} />
        <Route path="saved" element={<Saved />} />
        <Route path="reset" element={<Reset />} />
        <Route path="settings" element={<Settings />} />
      </Routes>
    </div>
  );
}
