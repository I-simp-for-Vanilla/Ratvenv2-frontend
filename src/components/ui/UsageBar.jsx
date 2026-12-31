const format = (n) => n.toLocaleString('fr-FR');

/** Barre de remplissage : part utilisée d'un quota, avec le détail utilisés / restants. */
export default function UsageBar({ label, used, left }) {
    const total = used + left;
    const percent = total > 0 ? (used / total) * 100 : 0;
    return (
        <>
            <div className="usage-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={used}
                aria-valuetext={`${format(used)} utilisés, ${format(left)} restants`}>
                <div style={{ width: `${percent}%` }} />
            </div>
            <div className="usage-legend">
                <span className="used"><b>{format(used)}</b> utilisés</span>
                <span className="left"><b>{format(left)}</b> restants</span>
            </div>
        </>
    );
}
