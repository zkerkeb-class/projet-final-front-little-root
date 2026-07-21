import { useEffect } from 'react';
import { useToastStore } from '../store/toastStore';

export function Toaster() {
    const { active_toast, is_leaving, dismissToast, popNextToast } = useToastStore();

    useEffect(() => {
        if (!active_toast || is_leaving) return;

        const timer = setTimeout(() => { dismissToast(); }, active_toast.duration);
        return () => clearTimeout(timer);
    }, [active_toast, is_leaving, dismissToast]);

    useEffect(() => {
        if (!is_leaving) return;

        const timer = setTimeout(() => { popNextToast(); }, 300); 
        return () => clearTimeout(timer);
    }, [is_leaving, popNextToast]);

    if (!active_toast) return null;

    return (
        <div style={{ position: 'fixed', bottom: '0', width: '100vw', zIndex: 9999, pointerEvents: 'none' }}>
            <div
                style={{
                    '--text-color': '#EAC983',
                    '--border-color': '#3F391D',
                    width: '100%',
                    display: 'flex',
                    padding: '0.5rem 1rem',
                    alignItems: 'center',
                    gap: '0.625rem',
                    borderTop: '3px solid var(--border-color)',
                    backgroundColor: '#271D07',
                    transition: 'transform 0.3s ease-in-out, opacity 0.3s ease-in-out',
                    opacity: is_leaving ? 0 : 1,
                    transform: is_leaving ? 'translateY(100%)' : 'translateY(0)',
                }}
            >
                <span className="material-symbols-rounded" style={{ fontVariationSettings: "'FILL' 0" }}> {active_toast.type === 'success' ? 'notification' : active_toast.type} </span>
                {active_toast.title ? <span>{active_toast.title}</span> : <></>}

                <div style={{ width: '2px', backgroundColor: 'var(--border-color)', alignSelf: 'stretch' }}></div>

                <span style={{ flex: 1, '--text-color': '#52B06F' }}>{active_toast.message}</span>

                <span className="material-symbols-rounded" onClick={dismissToast}>close</span>
            </div>
        </div>
  );
}