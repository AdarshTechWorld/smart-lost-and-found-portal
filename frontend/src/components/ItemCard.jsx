import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiBookOpen,
  FiBriefcase,
  FiCalendar,
  FiCpu,
  FiCreditCard,
  FiDroplet,
  FiKey,
  FiMapPin,
  FiPackage,
} from 'react-icons/fi';
import StatusBadge from './StatusBadge';
import { formatDate, getCategoryAccentColor } from '../utils/constants';

function CategoryIcon({ name = '' }) {
  const lower = name.toLowerCase();
  if (lower.includes('card') || lower.includes('id')) return <FiCreditCard />;
  if (lower.includes('electron')) return <FiCpu />;
  if (lower.includes('book') || lower.includes('note')) return <FiBookOpen />;
  if (lower.includes('key') || lower.includes('wallet')) return <FiKey />;
  if (lower.includes('bottle')) return <FiDroplet />;
  if (lower.includes('bag') || lower.includes('access')) return <FiBriefcase />;
  return <FiPackage />;
}

export default function ItemCard({
  item,
  detailPath,
  showStatus = false,
  matchScore = null,
}) {
  const accent = getCategoryAccentColor(item.category_name);

  return (
    <article className="item-card">
      <div className="item-card-media">
        {item.item_image ? (
          <img src={item.item_image} alt={item.item_name} />
        ) : (
          <div
            className="item-card-placeholder"
            style={{
              background: `linear-gradient(135deg, ${accent} 0%, ${accent}cc 100%)`,
            }}
          >
            <CategoryIcon name={item.category_name} />
            <span>{item.category_name}</span>
          </div>
        )}

        <div className="item-card-type-pos">
          <StatusBadge status={item.report_type} showDot={false} />
        </div>

        {matchScore !== null && (
          <div className="item-card-score-pos">{matchScore}% Match</div>
        )}
      </div>

      <div className="item-card-body">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
          <span className="item-card-category">{item.category_name}</span>
          {showStatus && <StatusBadge status={item.status} />}
        </div>

        <h3 className="item-card-title">{item.item_name}</h3>
        <p className="item-card-desc">{item.description}</p>

        {/* Privacy: never display reporter email/phone on public cards */}
        <div className="item-card-meta">
          <span>
            <FiMapPin size={13} />
            {item.location}
          </span>
          <span>
            <FiCalendar size={13} />
            {formatDate(item.report_date)}
          </span>
        </div>

        <div className="mt-3">
          <Link
            to={detailPath || `/student/items/${item.id}`}
            className="btn btn-slf-outline btn-sm w-100 d-flex align-items-center justify-content-center gap-1"
          >
            View Details <FiArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}

