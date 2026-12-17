import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="card">
      <EmptyState icon={Compass} title="Page not found" description="The page you're looking for doesn't exist or has moved." action={<Link to="/" className="btn-secondary">Go to overview</Link>} />
    </div>
  );
}
