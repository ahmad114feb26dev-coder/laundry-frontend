import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Package,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getMyOrdersApi } from '../../api/order.api';
import {
  formatDateTime,
  formatPickupDate,
  formatSlotLabel,
  ORDER_STATUS_META,
} from '../../utils/orders';
import { formatPkrAmount } from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import styles from './CustomerOrdersPage.module.css';

const PAGE_LIMIT = 10;
const POLL_INTERVAL_MS = 30 * 1000;

export default function CustomerOrdersPage() {
  const [activeTab, setActiveTab] = useState('active');
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
  const [counts, setCounts] = useState({ active: 0, past: 0, all: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const previousStatusMapRef = useRef(new Map());

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const params = {
          type: activeTab,
          page,
          limit: PAGE_LIMIT,
        };
        if (debouncedSearch) params.search = debouncedSearch;
        if (activeTab === 'past') {
          if (dateFrom) params.dateFrom = dateFrom;
          if (dateTo) params.dateTo = dateTo;
        }

        const res = await getMyOrdersApi(params);
        const fetchedOrders = res.data?.orders || [];

        if (silent && previousStatusMapRef.current.size > 0) {
          for (const ord of fetchedOrders) {
            const prevStatus = previousStatusMapRef.current.get(ord._id);
            if (prevStatus && prevStatus !== ord.status) {
              const label = ORDER_STATUS_META[ord.status]?.label || ord.status;
              toast.success(`Order ${ord.orderNumber} is now ${label}`);
            }
          }
        }

        const nextMap = new Map();
        for (const ord of fetchedOrders) {
          nextMap.set(ord._id, ord.status);
        }
        previousStatusMapRef.current = nextMap;

        setOrders(fetchedOrders);
        setPagination(
          res.data?.pagination || { total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 }
        );
        setCounts(res.data?.counts || { active: 0, past: 0, all: 0 });
      } catch (err) {
        if (!silent) {
          setError(getErrorMessage(err, 'Failed to load your orders'));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab, debouncedSearch, dateFrom, dateTo, page]
  );

  useEffect(() => {
    previousStatusMapRef.current = new Map();
    fetchOrders({ silent: false });
  }, [fetchOrders]);

  useEffect(() => {
    if (activeTab !== 'active') return undefined;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchOrders({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        fetchOrders({ silent: true });
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [activeTab, fetchOrders]);

  function handleTabSwitch(nextTab) {
    setActiveTab(nextTab);
    setPage(1);
    if (nextTab === 'active') {
      setDateFrom('');
      setDateTo('');
    }
  }

  const hasFilters = Boolean(searchInput.trim() || (activeTab === 'past' && (dateFrom || dateTo)));

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>My Orders</h1>
          <p className={styles.subtitle}>
            {activeTab === 'active'
              ? 'Live status updates automatically every 30 seconds.'
              : 'View your delivered and cancelled order history.'}
          </p>
        </div>

        <div className={styles.headactions}>
          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            onClick={() => fetchOrders({ silent: true })}
          >
            <RefreshCw className={styles.icon} />
            <span>Refresh</span>
          </Button>
          <Link to="/customer/order/new" className={styles.primarylink}>
            <Plus className={styles.icon} />
            <span>New Order</span>
          </Link>
        </div>
      </div>

      <div role="tablist" aria-label="Order list tabs" className={styles.tabs}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'active'}
          onClick={() => handleTabSwitch('active')}
          className={[styles.tab, activeTab === 'active' ? styles.tabactive : '']
            .filter(Boolean)
            .join(' ')}
        >
          <span>Active</span>
          <span
            className={[styles.count, activeTab === 'active' ? styles.countactive : '']
              .filter(Boolean)
              .join(' ')}
          >
            {counts.active}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'past'}
          onClick={() => handleTabSwitch('past')}
          className={[styles.tab, activeTab === 'past' ? styles.tabhistory : '']
            .filter(Boolean)
            .join(' ')}
        >
          <span>History</span>
          <span
            className={[styles.count, activeTab === 'past' ? styles.countactive : '']
              .filter(Boolean)
              .join(' ')}
          >
            {counts.past}
          </span>
        </button>
      </div>

      <Card className={styles.filters}>
        <div
          className={[styles.filtergrid, activeTab !== 'past' ? styles.single : '']
            .filter(Boolean)
            .join(' ')}
        >
          <div className={styles.field}>
            <label htmlFor="my-order-search" className={styles.fieldlabel}>
              Search Order Number
            </label>
            <div className={styles.searchwrap}>
              <Search className={styles.searchicon} />
              <input
                id="my-order-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by order number (e.g. LD-000001)..."
                className={styles.searchinput}
              />
            </div>
          </div>

          {activeTab === 'past' && (
            <>
              <div className={styles.field}>
                <label htmlFor="my-order-from" className={styles.fieldlabel}>
                  From Date
                </label>
                <input
                  id="my-order-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  className={styles.dateinput}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="my-order-to" className={styles.fieldlabel}>
                  To Date
                </label>
                <input
                  id="my-order-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  className={styles.dateinput}
                />
              </div>
            </>
          )}
        </div>

        {hasFilters && (
          <div className={styles.clearrow}>
            <button type="button" onClick={clearFilters} className={styles.clearbtn}>
              Clear filters
            </button>
          </div>
        )}
      </Card>

      {loading ? (
        <div className={styles.page} aria-label="Loading orders">
          {[1, 2, 3].map((i) => (
            <Card key={i} className={styles.skeleton}>
              <div className={styles.bar} style={{ width: '35%' }} />
              <div className={styles.bar} style={{ width: '70%' }} />
              <div className={styles.bar} style={{ width: '50%' }} />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className={styles.state}>
          <div className={[styles.statebadge, styles.errorbadge].join(' ')}>
            <AlertCircle className={styles.bigicon} />
          </div>
          <p className={styles.val}>{error}</p>
          <Button variant="outline" size="sm" onClick={() => fetchOrders()}>
            <RefreshCw className={styles.icon} />
            <span>Retry</span>
          </Button>
        </Card>
      ) : orders.length === 0 ? (
        <Card className={styles.state}>
          <div className={styles.statebadge}>
            <Package className={styles.bigicon} />
          </div>
          <h2 className={styles.val}>
            {hasFilters
              ? 'No matching orders found'
              : counts.all === 0
                ? 'Pehla order karein'
                : activeTab === 'active'
                  ? 'No active orders right now'
                  : 'No past orders yet'}
          </h2>
          <p className={styles.subtitle}>
            {hasFilters
              ? 'Try another order number or adjust the date filter.'
              : counts.all === 0
                ? 'Fresh laundry pickup & delivery right from your DHA doorstep.'
                : activeTab === 'active'
                  ? 'Ready for fresh laundry? Schedule your next pickup in 3 quick steps.'
                  : 'Completed and cancelled orders will appear here.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear Filters
            </Button>
          ) : (
            <Link to="/customer/order/new" className={styles.primarylink}>
              <Plus className={styles.icon} />
              <span>Pehla order karein</span>
            </Link>
          )}
        </Card>
      ) : (
        <>
          <div className={styles.cards}>
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status] || {
                label: order.status,
                color: 'slate',
              };
              const pieceCount = (order.items || []).reduce((sum, item) => sum + item.quantity, 0);
              const billUpdated = (order.billEdits || []).length > 0;

              return (
                <Card key={order._id} className={styles.ordercard}>
                  <div className={styles.pairs}>
                    <div className={styles.pair}>
                      <span className={styles.key}>Order #</span>
                      <span className={styles.val}>{order.orderNumber}</span>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Status</span>
                      <div className={styles.badges}>
                        <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                        {billUpdated && <Badge color="amber">Updated</Badge>}
                      </div>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Date</span>
                      <span className={styles.val}>{formatDateTime(order.createdAt)}</span>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Pickup Slot</span>
                      <span className={styles.val}>
                        {formatPickupDate(order.pickupDate)} ({formatSlotLabel(order.timeSlot)})
                      </span>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Items</span>
                      <span className={styles.val}>
                        {pieceCount} {pieceCount === 1 ? 'piece' : 'pieces'}
                      </span>
                    </div>
                    <div className={styles.pair}>
                      <span className={styles.key}>Total</span>
                      <span className={[styles.val, styles.total].join(' ')}>
                        {formatPkrAmount(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <Link to={`/customer/orders/${order._id}`} className={styles.detaillink}>
                    <span>Track &amp; Details</span>
                    <ArrowRight className={styles.icon} />
                  </Link>
                </Card>
              );
            })}
          </div>

          <Card className={styles.tablecard}>
            <div className={styles.tablewrap}>
              <table className={styles.table}>
                <thead className={styles.head}>
                  <tr>
                    <th className={styles.cell}>Order #</th>
                    <th className={styles.cell}>Date</th>
                    <th className={styles.cell}>Pickup Slot</th>
                    <th className={[styles.cell, styles.numeric].join(' ')}>Items</th>
                    <th className={[styles.cell, styles.numeric].join(' ')}>Total</th>
                    <th className={styles.cell}>Status</th>
                    <th className={[styles.cell, styles.numeric].join(' ')}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const statusMeta = ORDER_STATUS_META[order.status] || {
                      label: order.status,
                      color: 'slate',
                    };
                    const pieceCount = (order.items || []).reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );
                    const billUpdated = (order.billEdits || []).length > 0;

                    return (
                      <tr key={order._id}>
                        <td className={styles.cell}>
                          <strong>{order.orderNumber}</strong>
                        </td>
                        <td className={styles.cell}>{formatDateTime(order.createdAt)}</td>
                        <td className={styles.cell}>
                          <div>{formatPickupDate(order.pickupDate)}</div>
                          <div className={styles.key}>{formatSlotLabel(order.timeSlot)}</div>
                        </td>
                        <td className={[styles.cell, styles.numeric].join(' ')}>
                          {pieceCount} pcs
                        </td>
                        <td className={[styles.cell, styles.numeric, styles.total].join(' ')}>
                          <strong>{formatPkrAmount(order.totalAmount)}</strong>
                        </td>
                        <td className={styles.cell}>
                          <div className={styles.badges}>
                            <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                            {billUpdated && <Badge color="amber">Updated</Badge>}
                          </div>
                        </td>
                        <td className={[styles.cell, styles.numeric].join(' ')}>
                          <Link to={`/customer/orders/${order._id}`} className={styles.tablelink}>
                            <span>Details</span>
                            <ArrowRight className={styles.icon} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {pagination.totalPages > 1 && (
            <div className={styles.pager}>
              <p className={styles.subtitle}>
                Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>{' '}
                ({pagination.total} orders)
              </p>
              <div className={styles.pagerbtns}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className={styles.icon} />
                  <span>Prev</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  <span>Next</span>
                  <ChevronRight className={styles.icon} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
