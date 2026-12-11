export default function Notice({ icon = 'info-circle', action, children }) {
    return (
        <div className="notice" role="status">
            <i className={`bi bi-${icon}`} aria-hidden="true" />
            <span className="grow">{children}</span>
            {action}
        </div>
    );
}
