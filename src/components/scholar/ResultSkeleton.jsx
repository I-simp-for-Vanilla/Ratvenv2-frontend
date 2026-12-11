import Skeleton from '../ui/Skeleton';

export default function ResultSkeleton({ count = 5 }) {
    return Array.from({ length: count }, (_, i) => (
        <div key={i} className="card rcard" style={{ gridTemplateColumns: '1fr' }} aria-hidden="true">
            <Skeleton width="70%" height={18} />
            <Skeleton width="45%" height={12} />
            <Skeleton height={12} />
            <Skeleton width="85%" height={12} />
        </div>
    ));
}
