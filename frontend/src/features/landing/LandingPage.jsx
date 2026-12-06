import { HomePage } from './reactapp-original/HomePage.jsx';
import { Footer } from './reactapp-original/Footer.jsx';
import './reactapp-original/theme.css';

export default function LandingPage({ onLogin }) {
  return <div className="reactapp-landing">
    <a className="landing-skip-link" href="#main-content">Saltar al contenido</a>
    <HomePage onLogin={onLogin} />
    <Footer />
  </div>;
}
