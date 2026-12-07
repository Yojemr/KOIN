import { useEffect, useRef } from 'react';
import './Footer.css';

export const Footer = () => {
    const footerRef = useRef(null);

    useEffect(() => {
        const footer = footerRef.current;
        if (!footer) return undefined;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
            footer.classList.add('footer--visible');
            return undefined;
        }
        footer.classList.add('footer--reveal-ready');
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            footer.classList.add('footer--visible');
            observer.disconnect();
        }, { threshold: 0.1 });
        observer.observe(footer);
        return () => observer.disconnect();
    }, []);

    return (
        <footer className="footer" id="footer" ref={footerRef}>
            {/* Cierre de la landing de KOIN */}
            <div className="footer__body">
                <h2 className="footer__headline">
                    Tus finanzas, más claras.
                </h2>

                <p className="footer__disclaimer">
                    KOIN te ayuda a organizar ingresos, gastos y presupuestos personales desde una sola aplicación.
                </p>
            </div>

            {/* Marca de agua de KOIN en DM Sans */}
            <div className="footer__watermark" aria-hidden="true">
                KOIN
            </div>

            {/* Difuminado suave inferior */}
            <div className="footer__fade" aria-hidden="true" />
        </footer>
    );
};
