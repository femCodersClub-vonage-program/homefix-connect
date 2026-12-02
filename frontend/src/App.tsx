import IncidentDetail from './pages/IncidentDetail.js';
import ManagerView from './pages/ManagerView.js';

const DEFAULT_INCIDENT_ID = 'inc_demo';

export type AppView = 'default' | 'manager';

export function getIncidentIdFromUrl(search: string): string {
  const params = new URLSearchParams(search);
  return params.get('incidentId') ?? DEFAULT_INCIDENT_ID;
}

// E3-03: la gestora tiene su propia vista con ?view=manager.
export function getViewFromUrl(search: string): AppView {
  const params = new URLSearchParams(search);
  return params.get('view') === 'manager' ? 'manager' : 'default';
}

export default function App() {
  const { search } = window.location;
  const incidentId = getIncidentIdFromUrl(search);

  if (getViewFromUrl(search) === 'manager') {
    return <ManagerView incidentId={incidentId} />;
  }

  return <IncidentDetail incidentId={incidentId} />;
}
