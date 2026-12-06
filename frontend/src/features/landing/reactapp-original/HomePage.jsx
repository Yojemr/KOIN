import './components/Main.css';

export const HomePage = ({ onLogin }) => {
    return (
        <main id="main-content">
            <section className="hero" id="top" aria-labelledby="hero-title">
                <div className="hero__panel">
                    <div className="hero__content">
                        <nav className="hero__nav" aria-label="Navegación de KOIN">
                            <a className="hero__nav-brand" href="#top" aria-label="Nosotros somos KOIN">Nosotros somos</a>
                            <div className="hero__nav-links">
                                <a href="#top">Inicio</a>
                                <a href="#footer">Funciones</a>
                                <a href="#footer">Cómo funciona</a>
                            </div>
                            <div className="hero__nav-note" aria-label="Kaizen, tus finanzas paso a paso">
                                <strong>Kaizen</strong>
                                <span>Tus finanzas paso a paso</span>
                            </div>
                        </nav>

                        <div className="hero__center">
                            <h1 className="hero__name" id="hero-title" aria-label="KOIN">
                                {'KOIN'.split('').map((character, index) => (
                                    <span key={index} className="hero__char" style={{ animationDelay: `${index * 35}ms` }} aria-hidden="true">
                                        <span className="hero__char-inner">{character}</span>
                                    </span>
                                ))}
                            </h1>

                            <div className="hero__cta">
                                <button type="button" className="hero__action hero__action--primary" onClick={onLogin}>
                                    Iniciar sesión
                                </button>
                            </div>
                        </div>

                        <div className="hero__bottom">
                            <p className="hero__eyebrow">
                                Un peso con propósito para un futuro en equilibrio
                            </p>
                        </div>

                        <a className="hero__scroll" href="#footer">
                            Conoce KOIN <span aria-hidden="true">↘</span>
                        </a>
                    </div>
                </div>
            </section>
        </main>
    );
};
