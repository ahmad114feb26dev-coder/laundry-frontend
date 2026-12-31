import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calculator,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getPublicServicesApi } from '../../api/service.api';
import {
  formatPkrAmount,
  formatPkrPerPiece,
  getServiceImage,
  SERVICE_CATEGORY_BADGE_COLORS,
  SERVICE_CATEGORY_LABELS,
  SERVICE_CATEGORY_OPTIONS,
  SERVICE_TYPE_BADGE_COLORS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_OPTIONS,
} from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import styles from './RateListPage.module.css';

const SERVICE_TABS = [{ value: 'all', label: 'All Services' }, ...SERVICE_TYPE_OPTIONS];

function RateListSkeleton() {
  return (
    <div className={styles.page} aria-label="Loading rate list">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className={styles.skeleton}>
          <div className={styles.bar} style={{ width: '40%' }} />
          <div className={styles.bar} style={{ width: '75%' }} />
          <div className={styles.bar} style={{ width: '55%' }} />
        </Card>
      ))}
    </div>
  );
}

function QuantityControl({ quantity, itemName, onChange }) {
  return (
    <div className={styles.stepper}>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, quantity - 1))}
        disabled={quantity <= 0}
        aria-label={`Decrease quantity for ${itemName}`}
        className={styles.stepbtn}
      >
        <Minus className={styles.icon} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Quantity for ${itemName}`}
        value={quantity === 0 ? '' : String(quantity)}
        placeholder="0"
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '');
          if (digits === '') {
            onChange(0);
            return;
          }
          const parsed = Math.min(999, parseInt(digits, 10));
          onChange(Number.isNaN(parsed) ? 0 : parsed);
        }}
        className={styles.stepinput}
      />
      <button
        type="button"
        onClick={() => onChange(Math.min(999, quantity + 1))}
        aria-label={`Increase quantity for ${itemName}`}
        className={styles.stepbtn}
      >
        <Plus className={styles.icon} />
      </button>
    </div>
  );
}

export default function RateListPage() {
  const { user } = useAuth();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selectedItems, setSelectedItems] = useState({});
  const [estimateModalOpen, setEstimateModalOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getPublicServicesApi({
        serviceType: activeTab,
        category: categoryFilter,
        search: debouncedSearch,
      });
      const latestServices = response.data?.services || [];
      setServices(latestServices);

      setSelectedItems((prev) => {
        const next = { ...prev };
        for (const srv of latestServices) {
          if (next[srv._id]) {
            next[srv._id] = { ...next[srv._id], service: srv };
          }
        }
        return next;
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load rate list. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, categoryFilter, debouncedSearch]);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  function handleQuantityChange(service, nextQty) {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (nextQty <= 0) {
        delete next[service._id];
      } else {
        next[service._id] = { service, quantity: nextQty };
      }
      return next;
    });
  }

  function clearEstimate() {
    setSelectedItems({});
    setEstimateModalOpen(false);
  }

  const estimateList = useMemo(() => Object.values(selectedItems), [selectedItems]);
  const totalPieces = useMemo(
    () => estimateList.reduce((sum, entry) => sum + entry.quantity, 0),
    [estimateList]
  );
  const estimatedTotal = useMemo(
    () => estimateList.reduce((sum, entry) => sum + entry.quantity * entry.service.pricePerPiece, 0),
    [estimateList]
  );

  const hasFilters = activeTab !== 'all' || categoryFilter !== 'all' || Boolean(searchInput.trim());

  function resetFilters() {
    setActiveTab('all');
    setCategoryFilter('all');
    setSearchInput('');
    setDebouncedSearch('');
  }

  return (
    <div
      className={[
        styles.page,
        !user ? styles.guest : '',
        totalPieces > 0 ? styles.padded : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.hero}>
        <div className={styles.heading}>
          <span className={styles.pill}>
            <Sparkles className={styles.icon} />
            <span>Transparent PKR Pricing • DHA Phases 1–4</span>
          </span>
          <h1 className={styles.title}>Laundry Rate List</h1>
          <p className={styles.subtitle}>
            Browse per-piece rates and enter quantities below to calculate your estimated total.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEstimateModalOpen(true)}
          className={styles.estimatebtn}
        >
          <Calculator className={styles.icon} />
          <span>
            Estimate: {formatPkrAmount(estimatedTotal)}
            {totalPieces > 0 ? ` (${totalPieces})` : ''}
          </span>
        </button>
      </div>

      <div role="tablist" aria-label="Filter by service type" className={styles.tabs}>
        {SERVICE_TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.value)}
              className={[styles.tab, isActive ? styles.active : ''].filter(Boolean).join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <Card className={styles.filters}>
        <div className={styles.filtergrid}>
          <div className={styles.field}>
            <label htmlFor="rate-search" className={styles.fieldlabel}>
              Search Item
            </label>
            <div className={styles.searchwrap}>
              <Search className={styles.searchicon} />
              <input
                id="rate-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search item (e.g. Shirt, Suit, Bedsheet)..."
                className={styles.searchinput}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="rate-category" className={styles.fieldlabel}>
              Category
            </label>
            <select
              id="rate-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={styles.select}
            >
              <option value="all">All Categories</option>
              {SERVICE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <RateListSkeleton />
      ) : error ? (
        <Card className={styles.state}>
          <div className={[styles.statebadge, styles.errorbadge].join(' ')}>
            <AlertCircle className={styles.bigicon} />
          </div>
          <h2 className={styles.itemtitle}>Could not load rate list</h2>
          <p className={styles.subtitle}>{error}</p>
          <Button onClick={fetchRates}>
            <RefreshCw className={styles.icon} />
            <span>Retry</span>
          </Button>
        </Card>
      ) : services.length === 0 ? (
        <Card className={styles.state}>
          <div className={styles.statebadge}>
            <ShoppingBag className={styles.bigicon} />
          </div>
          <h2 className={styles.itemtitle}>No services found</h2>
          <p className={styles.subtitle}>
            {hasFilters
              ? 'Try another search term, category, or service tab.'
              : 'No active services are published yet. Please check back soon.'}
          </p>
          {hasFilters && (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Clear Filters
            </Button>
          )}
        </Card>
      ) : (
        <>
          <div className={styles.cards}>
            {services.map((service) => {
              const qty = selectedItems[service._id]?.quantity || 0;
              const subtotal = qty * service.pricePerPiece;

              return (
                <Card
                  key={service._id}
                  className={[styles.itemcard, qty > 0 ? styles.selected : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className={styles.media}>
                    <img
                      src={getServiceImage(service)}
                      alt={service.itemName}
                      loading="lazy"
                      className={styles.photo}
                    />
                  </div>
                  <div className={styles.pairs}>
                    <div className={styles.pair}>
                      <span className={styles.key}>Item</span>
                      <span className={styles.val}>{service.itemName}</span>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Category</span>
                      <Badge color={SERVICE_CATEGORY_BADGE_COLORS[service.category]}>
                        {SERVICE_CATEGORY_LABELS[service.category]}
                      </Badge>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Service Type</span>
                      <Badge color={SERVICE_TYPE_BADGE_COLORS[service.serviceType]}>
                        {SERVICE_TYPE_LABELS[service.serviceType]}
                      </Badge>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Price</span>
                      <span className={[styles.val, styles.price].join(' ')}>
                        {formatPkrPerPiece(service.pricePerPiece)}
                      </span>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Quantity</span>
                      <QuantityControl
                        quantity={qty}
                        itemName={service.itemName}
                        onChange={(nextQty) => handleQuantityChange(service, nextQty)}
                      />
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Subtotal</span>
                      <span className={styles.val}>
                        {qty > 0 ? formatPkrAmount(subtotal) : '—'}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className={styles.tablecard}>
            <div className={styles.tablewrap}>
              <table className={styles.table}>
                <thead className={styles.head}>
                  <tr>
                    <th className={styles.cell}>Item</th>
                    <th className={styles.cell}>Category</th>
                    <th className={styles.cell}>Service Type</th>
                    <th className={[styles.cell, styles.numeric].join(' ')}>Price</th>
                    <th className={[styles.cell, styles.center].join(' ')}>Qty (Estimate)</th>
                    <th className={[styles.cell, styles.numeric].join(' ')}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => {
                    const qty = selectedItems[service._id]?.quantity || 0;
                    const subtotal = qty * service.pricePerPiece;

                    return (
                      <tr key={service._id} className={qty > 0 ? styles.highlight : ''}>
                        <td className={styles.cell}>
                          <div className={styles.itemcell}>
                            <img
                              src={getServiceImage(service)}
                              alt={service.itemName}
                              loading="lazy"
                              className={styles.thumb}
                            />
                            <strong>{service.itemName}</strong>
                          </div>
                        </td>
                        <td className={styles.cell}>
                          <Badge color={SERVICE_CATEGORY_BADGE_COLORS[service.category]}>
                            {SERVICE_CATEGORY_LABELS[service.category]}
                          </Badge>
                        </td>
                        <td className={styles.cell}>
                          <Badge color={SERVICE_TYPE_BADGE_COLORS[service.serviceType]}>
                            {SERVICE_TYPE_LABELS[service.serviceType]}
                          </Badge>
                        </td>
                        <td className={[styles.cell, styles.numeric, styles.price].join(' ')}>
                          <strong>{formatPkrPerPiece(service.pricePerPiece)}</strong>
                        </td>
                        <td className={[styles.cell, styles.center].join(' ')}>
                          <QuantityControl
                            quantity={qty}
                            itemName={service.itemName}
                            onChange={(nextQty) => handleQuantityChange(service, nextQty)}
                          />
                        </td>
                        <td className={[styles.cell, styles.numeric].join(' ')}>
                          <strong>{qty > 0 ? formatPkrAmount(subtotal) : '—'}</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {totalPieces > 0 && (
        <div
          className={[styles.sticky, user ? styles.stickyuser : ''].filter(Boolean).join(' ')}
        >
          <div className={styles.stickyinner}>
            <div>
              <p className={styles.key}>
                Estimated Total ({totalPieces} {totalPieces === 1 ? 'piece' : 'pieces'})
              </p>
              <p className={styles.total}>{formatPkrAmount(estimatedTotal)}</p>
            </div>
            <div className={styles.stickyactions}>
              <Button variant="ghost" size="sm" onClick={clearEstimate}>
                Clear
              </Button>
              <Button size="sm" onClick={() => setEstimateModalOpen(true)}>
                <Calculator className={styles.icon} />
                <span>Breakdown</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={estimateModalOpen}
        onClose={() => setEstimateModalOpen(false)}
        title="Price Estimate Calculator"
        subtitle="Estimated total based on current per-piece PKR rates"
      >
        {estimateList.length === 0 ? (
          <div className={styles.state}>
            <p className={styles.subtitle}>
              No items selected yet. Use the + buttons on any service to calculate your estimated
              laundry bill.
            </p>
            <Button variant="outline" onClick={() => setEstimateModalOpen(false)}>
              Browse Services
            </Button>
          </div>
        ) : (
          <div>
            <div className={styles.modalitems}>
              {estimateList.map(({ service, quantity }) => (
                <div key={service._id} className={styles.modalrow}>
                  <div className={styles.modalinfo}>
                    <p className={styles.itemtitle}>{service.itemName}</p>
                    <p className={styles.key}>
                      {SERVICE_CATEGORY_LABELS[service.category]} •{' '}
                      {SERVICE_TYPE_LABELS[service.serviceType]} • {quantity} &times; Rs.{' '}
                      {service.pricePerPiece}
                    </p>
                  </div>
                  <div className={styles.modalright}>
                    <span className={styles.val}>
                      {formatPkrAmount(quantity * service.pricePerPiece)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${service.itemName} from estimate`}
                      onClick={() => handleQuantityChange(service, 0)}
                      className={styles.remove}
                    >
                      <Trash2 className={styles.icon} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.summarybox}>
              <div className={styles.summaryrow}>
                <span>Total Pieces</span>
                <strong>{totalPieces}</strong>
              </div>
              <div className={[styles.summaryrow, styles.summarytotal].join(' ')}>
                <span>Estimated Total</span>
                <span>{formatPkrAmount(estimatedTotal)}</span>
              </div>
            </div>

            <div className={styles.modalfoot}>
              <Button variant="outline" size="sm" onClick={clearEstimate}>
                Clear Estimate
              </Button>
              {!user ? (
                <Link to="/signup" className={styles.ctalink}>
                  Sign Up to Book Pickup
                </Link>
              ) : user.role === 'customer' ? (
                <Link to="/customer/order/new" className={styles.ctalink}>
                  Place Order Now
                </Link>
              ) : (
                <Button size="sm" onClick={() => setEstimateModalOpen(false)}>
                  Done
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
