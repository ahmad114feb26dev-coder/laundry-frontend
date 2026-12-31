import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Bike,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getAdminOrdersApi, getRiderCashSummaryApi } from '../../api/adminOrder.api';
import {
  ADMIN_ORDER_TABS,
  formatPickupDate,
  formatSlotLabel,
  ORDER_STATUS_META,
} from '../../utils/orders';
import { formatPkrAmount } from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import styles from './AdminOrdersPage.module.css';

const PAGE_LIMIT = 10;
const AUTO_REFRESH_MS = 30 * 1000;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
  const [tabCounts, setTabCounts] = useState({});
  const [unassignedCount, setUnassignedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const [activeTab, setActiveTab] = useState('pending');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [showCashSummary, setShowCashSummary] = useState(false);
  const [cashRange, setCashRange] = useState('today');
  const [cashSummary, setCashSummary] = useState(null);
  const [cashLoading, setCashLoading] = useState(false);
  const [riderModuleEnabled, setRiderModuleEnabled] = useState(true);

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
          tab: activeTab,
          assignment: assignmentFilter,
          page,
          limit: PAGE_LIMIT,
        };
        if (debouncedSearch) params.search = debouncedSearch;
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;

        const res = await getAdminOrdersApi(params);
        setOrders(res.data?.orders || []);
        setPagination(
          res.data?.pagination || { total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 }
        );
        setTabCounts(res.data?.tabCounts || {});
        setUnassignedCount(res.data?.unassignedCount || 0);
        setLastUpdatedAt(new Date());
      } catch (err) {
        if (!silent) {
          setError(getErrorMessage(err, 'Failed to fetch orders'));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab, assignmentFilter, debouncedSearch, dateFrom, dateTo, page]
  );

  const fetchCashSummary = useCallback(async () => {
    setCashLoading(true);
    try {
      const res = await getRiderCashSummaryApi({ range: cashRange });
      setCashSummary(res.data);
      setRiderModuleEnabled(true);
    } catch (err) {
      if (err?.response?.data?.code === 'RIDER_MODULE_DISABLED') {
        setRiderModuleEnabled(false);
        setShowCashSummary(false);
      }
    } finally {
      setCashLoading(false);
    }
  }, [cashRange]);

  useEffect(() => {
    if (showCashSummary) {
      fetchCashSummary();
    }
  }, [showCashSummary, fetchCashSummary]);

  useEffect(() => {
    fetchOrders({ silent: false });
  }, [fetchOrders]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchOrders({ silent: true });
      }
    }, AUTO_REFRESH_MS);

    return () => window.clearInterval(intervalId);
  }, [fetchOrders]);

  const hasFilters = Boolean(searchInput.trim() || dateFrom || dateTo || assignmentFilter !== 'all');

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setDateFrom('');
    setDateTo('');
    setAssignmentFilter('all');
    setPage(1);
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Order Management</h1>
          <p className={styles.subtitle}>
            Auto-refreshes every 30 seconds
            {lastUpdatedAt
              ? ` • Updated ${lastUpdatedAt.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`
              : ''}
          </p>
        </div>

        <div className={styles.headactions}>
          {riderModuleEnabled && (
            <Button
              variant={showCashSummary ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowCashSummary((prev) => !prev)}
            >
              <Banknote className={styles.icon} />
              <span>Rider Cash</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            onClick={() => {
              fetchOrders({ silent: true });
              if (showCashSummary) fetchCashSummary();
            }}
          >
            <RefreshCw className={styles.icon} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {showCashSummary && riderModuleEnabled && (
        <Card className={styles.cashcard}>
          <div className={styles.cashhead}>
            <div className={styles.cashtitlewrap}>
              <Bike className={styles.cashicon} />
              <h2 className={styles.cashtitle}>Rider-Wise COD Cash Summary</h2>
            </div>

            <div className={styles.rangebtns}>
              <button
                type="button"
                onClick={() => setCashRange('today')}
                className={[
                  styles.rangebtn,
                  cashRange === 'today' ? styles.rangeactive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCashRange('all')}
                className={[
                  styles.rangebtn,
                  cashRange === 'all' ? styles.rangeactive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                All Time
              </button>
            </div>
          </div>

          {cashLoading ? (
            <p className={styles.cashnote}>Loading cash summary...</p>
          ) : !cashSummary || cashSummary.riders?.length === 0 ? (
            <p className={styles.cashnote}>
              No delivered rider COD collections recorded for this period yet.
            </p>
          ) : (
            <>
              <div className={styles.cashgrid}>
                {cashSummary.riders.map((row) => (
                  <div key={row.riderId} className={styles.cashrow}>
                    <div className={styles.cashrider}>
                      <p className={styles.ridername}>{row.riderName}</p>
                      <p className={styles.ridercount}>
                        {row.deliveredOrdersCount}{' '}
                        {row.deliveredOrdersCount === 1 ? 'delivery' : 'deliveries'}
                      </p>
                    </div>
                    <p className={styles.rideramount}>
                      {formatPkrAmount(row.totalCashCollected)}
                    </p>
                  </div>
                ))}
              </div>
              <div className={styles.cashtotals}>
                <span>
                  Total Delivered by Riders: {cashSummary.totals?.totalDeliveredOrders || 0}
                </span>
                <span>
                  Total COD Cash: {formatPkrAmount(cashSummary.totals?.totalCashCollected || 0)}
                </span>
              </div>
            </>
          )}
        </Card>
      )}

      <div role="tablist" aria-label="Order status tabs" className={styles.tabs}>
        {ADMIN_ORDER_TABS.map((tab) => {
          const active = activeTab === tab.key;
          const count = tabCounts[tab.key];
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={[styles.tab, active ? styles.tabactive : '']
                .filter(Boolean)
                .join(' ')}
            >
              <span>{tab.label}</span>
              {typeof count === 'number' && (
                <span
                  className={[styles.tabcount, active ? styles.tabcountactive : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <Card className={styles.filtercard}>
        <div className={styles.filters}>
          <div className={styles.field}>
            <label htmlFor="order-search" className={styles.fieldlabel}>
              Search Orders
            </label>
            <div className={styles.searchwrap}>
              <Search className={styles.searchicon} />
              <input
                id="order-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Order # (LD-...), name, phone..."
                className={styles.searchinput}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="order-assignment" className={styles.fieldlabel}>
              Rider Assignment
            </label>
            <select
              id="order-assignment"
              value={assignmentFilter}
              onChange={(e) => {
                setAssignmentFilter(e.target.value);
                if (e.target.value === 'unassigned') {
                  setActiveTab('all');
                }
                setPage(1);
              }}
              className={styles.control}
            >
              <option value="all">All Riders</option>
              <option value="unassigned">Unassigned ({unassignedCount})</option>
              <option value="assigned">Assigned</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="order-date-from" className={styles.fieldlabel}>
              Pickup From
            </label>
            <input
              id="order-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className={styles.control}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="order-date-to" className={styles.fieldlabel}>
              Pickup To
            </label>
            <input
              id="order-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className={styles.control}
            />
          </div>
        </div>

        {hasFilters && (
          <div className={styles.clearrow}>
            <button type="button" onClick={clearFilters} className={styles.clearbtn}>
              Clear search &amp; date filters
            </button>
          </div>
        )}
      </Card>

      {loading ? (
        <div className={styles.skeletonlist}>
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className={styles.skeletoncard}>
              <div className={styles.skeletonrow}>
                <div className={styles.skeletonbar} />
                <div className={styles.skeletonpill} />
              </div>
              <div className={styles.skeletonline} />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className={styles.statebox}>
          <AlertCircle className={styles.erroricon} />
          <p className={styles.statetitle}>{error}</p>
          <div className={styles.retrywrap}>
            <Button variant="outline" size="sm" onClick={() => fetchOrders()}>
              <RefreshCw className={styles.icon} />
              <span>Retry</span>
            </Button>
          </div>
        </Card>
      ) : orders.length === 0 ? (
        <Card className={styles.statebox}>
          <Package className={styles.emptyicon} />
          <p className={styles.statetitle}>No orders in this tab</p>
          <p className={styles.statesub}>
            {hasFilters
              ? 'Try adjusting your search or pickup date range.'
              : 'Orders matching this stage will appear here automatically.'}
          </p>
        </Card>
      ) : (
        <>
          <div className={styles.cards}>
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status] || {
                label: order.status,
                color: 'slate',
              };
              const pieces = (order.items || []).reduce((sum, i) => sum + i.quantity, 0);

              return (
                <Card key={order._id} className={styles.ordercard}>
                  <dl className={styles.datalist}>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Order #</dt>
                      <dd className={styles.ordercode}>{order.orderNumber}</dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Status</dt>
                      <dd>
                        <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Customer</dt>
                      <dd className={styles.dataval}>{order.customerId?.name || 'Customer'}</dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Phone</dt>
                      <dd className={styles.dataval}>{order.contactPhone}</dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Pickup Slot</dt>
                      <dd className={styles.slotval}>
                        <Calendar className={styles.sloticon} />
                        <span>
                          {formatPickupDate(order.pickupDate)} • {formatSlotLabel(order.timeSlot)}
                        </span>
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Items</dt>
                      <dd className={styles.dataval}>{pieces} pcs</dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Payment</dt>
                      <dd>
                        <Badge color={order.paymentStatus === 'paid' ? 'emerald' : 'amber'}>
                          {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                        </Badge>
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Total</dt>
                      <dd className={styles.totalval}>{formatPkrAmount(order.totalAmount)}</dd>
                    </div>
                  </dl>

                  <Link to={`/admin/orders/${order._id}`} className={styles.managelink}>
                    <span>Manage Order</span>
                    <ArrowRight className={styles.icon} />
                  </Link>
                </Card>
              );
            })}
          </div>

          <Card className={styles.tablecard}>
            <div className={styles.tablewrap}>
              <table className={styles.table}>
                <thead className={styles.thead}>
                  <tr>
                    <th className={styles.th}>Order #</th>
                    <th className={styles.th}>Customer</th>
                    <th className={styles.th}>Pickup Slot</th>
                    <th className={styles.thright}>Items</th>
                    <th className={styles.thright}>Total</th>
                    <th className={styles.th}>Status</th>
                    <th className={styles.thright}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const statusMeta = ORDER_STATUS_META[order.status] || {
                      label: order.status,
                      color: 'slate',
                    };
                    const pieces = (order.items || []).reduce((sum, i) => sum + i.quantity, 0);

                    return (
                      <tr key={order._id} className={styles.tr}>
                        <td className={styles.td}>
                          <p className={styles.cellmain}>{order.orderNumber}</p>
                        </td>
                        <td className={styles.td}>
                          <p className={styles.cellmain}>
                            {order.customerId?.name || 'Customer'}
                          </p>
                          <p className={styles.cellsub}>{order.contactPhone}</p>
                        </td>
                        <td className={styles.td}>
                          <p className={styles.cellmain}>{formatPickupDate(order.pickupDate)}</p>
                          <p className={styles.cellsub}>{formatSlotLabel(order.timeSlot)}</p>
                        </td>
                        <td className={styles.tdnum}>{pieces} pcs</td>
                        <td className={styles.tdnum}>
                          <div className={styles.cellstack}>
                            <span className={styles.cellmain}>
                              {formatPkrAmount(order.totalAmount)}
                            </span>
                            <Badge color={order.paymentStatus === 'paid' ? 'emerald' : 'amber'}>
                              {order.paymentStatus === 'paid' ? 'Paid' : 'COD Unpaid'}
                            </Badge>
                          </div>
                        </td>
                        <td className={styles.td}>
                          <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                        </td>
                        <td className={styles.tdright}>
                          <Link to={`/admin/orders/${order._id}`} className={styles.tablelink}>
                            <span>Manage</span>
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

          <div className={styles.pager}>
            <p className={styles.pageinfo}>
              Page <span className={styles.pagestrong}>{pagination.page}</span> of{' '}
              <span className={styles.pagestrong}>{pagination.totalPages}</span> ({pagination.total}{' '}
              orders)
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
        </>
      )}
    </div>
  );
}
