import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileEdit,
  Loader2,
  MapPin,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cancelOrderApi, getOrderByIdApi } from '../../api/order.api';
import { getPublicServicesApi } from '../../api/service.api';
import {
  formatDateTime,
  formatPickupDate,
  formatSlotLabel,
  isActiveOrderStatus,
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
  saveCart,
} from '../../utils/orders';
import { formatDhaAddress } from '../../utils/roles';
import {
  formatPkrAmount,
  SERVICE_CATEGORY_LABELS,
  SERVICE_TYPE_LABELS,
} from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import styles from './CustomerOrderDetailPage.module.css';

const POLL_INTERVAL_MS = 30 * 1000;

export default function CustomerOrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const navState = location.state || {};

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);

  const prevStatusRef = useRef(null);

  const fetchOrder = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await getOrderByIdApi(id);
        const freshOrder = res.data?.order || null;

        if (
          silent &&
          freshOrder &&
          prevStatusRef.current &&
          prevStatusRef.current !== freshOrder.status
        ) {
          const nextLabel = ORDER_STATUS_META[freshOrder.status]?.label || freshOrder.status;
          toast.success(`Order ${freshOrder.orderNumber} status updated to ${nextLabel}!`);
        }

        if (freshOrder) {
          prevStatusRef.current = freshOrder.status;
        }
        setOrder(freshOrder);
      } catch (err) {
        if (!silent) {
          setError(getErrorMessage(err, 'Could not load order details'));
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    prevStatusRef.current = null;
    fetchOrder({ silent: false });
  }, [fetchOrder]);

  const orderIsActive = isActiveOrderStatus(order?.status);

  useEffect(() => {
    if (!orderIsActive) return undefined;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchOrder({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        fetchOrder({ silent: true });
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [orderIsActive, fetchOrder]);

  async function handleConfirmCancel() {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await cancelOrderApi(order._id);
      const cancelled = res.data?.order;
      prevStatusRef.current = cancelled?.status || 'cancelled';
      setOrder(cancelled);
      setCancelModalOpen(false);
      toast.success('Order cancelled and pickup slot released');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel order'));
    } finally {
      setCancelling(false);
    }
  }

  async function handleReorder() {
    if (!order || reordering) return;
    setReordering(true);
    try {
      const res = await getPublicServicesApi();
      const activeServices = res.data?.services || [];
      const activeMap = new Map(activeServices.map((s) => [s._id, s]));

      const quantities = {};
      const skippedItems = [];
      let addedCount = 0;

      for (const item of order.items || []) {
        const srvId = String(item.serviceId);
        if (activeMap.has(srvId)) {
          quantities[srvId] = Math.min(100, (quantities[srvId] || 0) + item.quantity);
          addedCount += 1;
        } else {
          skippedItems.push(item.itemName);
        }
      }

      if (addedCount === 0) {
        toast.error(
          `None of the services from ${order.orderNumber} are currently available (${skippedItems.join(', ')}).`
        );
        return;
      }

      saveCart(user?._id, {
        quantities,
        pickupDate: '',
        timeSlot: '',
        instructions: order.instructions || '',
      });

      if (skippedItems.length > 0) {
        toast(
          `Skipped unavailable services: ${skippedItems.join(', ')}. Remaining items loaded with current rates.`,
          { duration: 5000 }
        );
      } else {
        toast.success(`Items from ${order.orderNumber} added to cart with current rates!`);
      }

      navigate('/customer/order/new', {
        state: {
          reorderSummary: {
            fromOrderNumber: order.orderNumber,
            addedCount,
            skippedItems,
          },
        },
      });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not prepare reorder. Please try again.'));
    } finally {
      setReordering(false);
    }
  }

  if (loading) {
    return (
      <div className={styles.loader}>
        <Loader2 className={styles.spinner} />
        <span>Loading order details...</span>
      </div>
    );
  }

  if (error || !order) {
    return (
      <Card className={styles.state}>
        <AlertCircle className={styles.accenticon} />
        <h1 className={styles.title}>Order Unavailable</h1>
        <p className={styles.meta}>{error || 'Order not found'}</p>
        <div className={styles.topactions}>
          <Button variant="outline" size="sm" onClick={() => fetchOrder()}>
            <RefreshCw className={styles.icon} />
            <span>Retry</span>
          </Button>
          <Link to="/customer/orders" className={styles.primarylink}>
            Back to My Orders
          </Link>
        </div>
      </Card>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.status] || { label: order.status, color: 'slate' };
  const isCancelled = order.status === 'cancelled';
  const currentStepIndex = ORDER_TIMELINE_STEPS.findIndex((s) => s.key === order.status);
  const historyByStatus = new Map(
    (order.statusHistory || []).map((entry) => [entry.status, entry])
  );
  const cancelEntry = historyByStatus.get('cancelled');
  const billWasEdited = (order.billEdits || []).length > 0;
  const originalBillTotal = billWasEdited ? order.billEdits[0].oldTotal : null;

  return (
    <div className={styles.page}>
      <div className={[styles.printhead, 'printonly'].join(' ')}>
        <div className={styles.printrow}>
          <div>
            <h1>DHA Laundry</h1>
            <p className={styles.meta}>Doorstep Pickup &amp; Delivery — DHA Phases 1–4</p>
          </div>
          <div>
            <strong>INVOICE #{order.orderNumber}</strong>
            <p className={styles.meta}>Date: {formatDateTime(order.createdAt)}</p>
          </div>
        </div>
      </div>

      <div className={[styles.topbar, 'noprint'].join(' ')}>
        <Link to="/customer/orders" className={styles.backlink}>
          <ArrowLeft className={styles.icon} />
          <span>Back to My Orders</span>
        </Link>

        <div className={styles.topactions}>
          {orderIsActive && (
            <span className={styles.live}>
              <span className={styles.dot} />
              <span>Live tracking</span>
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className={styles.icon} />
            <span>Print Invoice</span>
          </Button>
          <Button size="sm" loading={reordering} onClick={handleReorder}>
            <RotateCcw className={styles.icon} />
            <span>Reorder</span>
          </Button>
        </div>
      </div>

      {navState.justPlaced && navState.priceChanged && (
        <Card className={[styles.alert, styles.amber, 'noprint'].join(' ')}>
          <AlertTriangle className={styles.icon} />
          <div>
            <strong>Order Confirmed with Updated Total</strong>
            <p className={styles.meta}>
              Item rates were updated while placing your order. Your final confirmed total is{' '}
              <strong>{formatPkrAmount(order.totalAmount)}</strong> (previously{' '}
              {formatPkrAmount(navState.previousTotal)}).
            </p>
          </div>
        </Card>
      )}

      {navState.justPlaced && !navState.priceChanged && (
        <Card className={[styles.alert, styles.emerald, 'noprint'].join(' ')}>
          <CheckCircle2 className={styles.icon} />
          <div>
            <strong>Order {order.orderNumber} Placed Successfully</strong>
            <p className={styles.meta}>
              We have reserved your pickup slot for {formatPickupDate(order.pickupDate)} (
              {formatSlotLabel(order.timeSlot)}).
            </p>
          </div>
        </Card>
      )}

      <Card className={styles.header}>
        <div>
          <div className={styles.badges}>
            <h1 className={styles.title}>{order.orderNumber}</h1>
            <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
            {billWasEdited && <Badge color="amber">Updated</Badge>}
          </div>
          <p className={styles.meta}>Placed on {formatDateTime(order.createdAt)}</p>
        </div>

        <div className={styles.headerright}>
          <div className={styles.cod}>
            <Wallet className={styles.icon} />
            <span>COD • {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}</span>
          </div>

          {order.status === 'pending' && (
            <Button
              variant="dangerOutline"
              size="sm"
              onClick={() => setCancelModalOpen(true)}
              className="noprint"
            >
              <XCircle className={styles.icon} />
              <span>Cancel Order</span>
            </Button>
          )}
        </div>
      </Card>

      <Card className={[styles.section, isCancelled ? styles.rose : ''].filter(Boolean).join(' ')}>
        <h2 className={styles.sectiontitle}>Order Status</h2>

        {isCancelled ? (
          <div className={styles.vertical}>
            <div className={[styles.alert, styles.rose].join(' ')}>
              <XCircle className={styles.icon} />
              <div>
                <strong>Order Cancelled</strong>
                <p className={styles.meta}>
                  <strong>Reason:</strong> {cancelEntry?.note || 'Cancelled before pickup'}
                </p>
                {cancelEntry?.changedAt && (
                  <p className={styles.meta}>
                    Cancelled on {formatDateTime(cancelEntry.changedAt)}
                  </p>
                )}
              </div>
            </div>

            <ol className={styles.vertical}>
              {(order.statusHistory || []).map((entry, idx) => {
                const meta = ORDER_STATUS_META[entry.status] || {
                  label: entry.status,
                  color: 'slate',
                };
                const cancelledStep = entry.status === 'cancelled';
                return (
                  <li key={`${entry.status}-${idx}`} className={styles.vstep}>
                    <div
                      className={[
                        styles.circle,
                        cancelledStep ? styles.cancelcircle : styles.done,
                      ].join(' ')}
                    >
                      {cancelledStep ? (
                        <XCircle className={styles.icon} />
                      ) : (
                        <Check className={styles.icon} />
                      )}
                    </div>
                    <div className={styles.stepinfo}>
                      <p className={styles.steplabel}>{meta.label}</p>
                      <p className={styles.meta}>{formatDateTime(entry.changedAt)}</p>
                      {entry.note && <p className={styles.meta}>{entry.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <>
            <ol className={styles.horizontal}>
              {ORDER_TIMELINE_STEPS.map((stepObj, idx) => {
                const isDone = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                const historyEntry = historyByStatus.get(stepObj.key);
                const isLast = idx === ORDER_TIMELINE_STEPS.length - 1;

                return (
                  <li key={stepObj.key} className={styles.hstep}>
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className={[
                          styles.hline,
                          idx < currentStepIndex ? styles.vlinedone : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      />
                    )}
                    <div
                      className={[
                        styles.circle,
                        isCurrent ? styles.current : isDone ? styles.done : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {isDone ? <Check className={styles.icon} /> : idx + 1}
                    </div>
                    <p
                      className={[styles.hlabel, !isDone ? styles.stepmuted : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {stepObj.label}
                    </p>
                    <p className={styles.hdate}>
                      {historyEntry ? formatDateTime(historyEntry.changedAt) : '—'}
                    </p>
                  </li>
                );
              })}
            </ol>

            <ol className={styles.vertical}>
              {ORDER_TIMELINE_STEPS.map((stepObj, idx) => {
                const isDone = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                const historyEntry = historyByStatus.get(stepObj.key);
                const isLast = idx === ORDER_TIMELINE_STEPS.length - 1;

                return (
                  <li key={stepObj.key} className={styles.vstep}>
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={[
                          styles.vline,
                          idx < currentStepIndex ? styles.vlinedone : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      />
                    )}
                    <div
                      className={[
                        styles.circle,
                        isCurrent ? styles.current : isDone ? styles.done : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {isDone ? <Check className={styles.icon} /> : idx + 1}
                    </div>
                    <div className={styles.stepinfo}>
                      <p
                        className={[styles.steplabel, !isDone ? styles.stepmuted : '']
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {stepObj.label}
                      </p>
                      {historyEntry ? (
                        <>
                          <p className={styles.meta}>{formatDateTime(historyEntry.changedAt)}</p>
                          {historyEntry.note && <p className={styles.meta}>{historyEntry.note}</p>}
                        </>
                      ) : (
                        <p className={styles.meta}>Upcoming</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </Card>

      <div className={styles.grid}>
        <Card className={styles.section}>
          <div className={styles.sectionhead}>
            <h2 className={styles.sectiontitle} style={{ marginBottom: 0 }}>
              Items &amp; Bill Summary
            </h2>
            {billWasEdited && <Badge color="amber">Updated</Badge>}
          </div>

          <div className={styles.items}>
            {(order.items || []).map((item, idx) => (
              <div key={`${item.serviceId}-${idx}`} className={styles.itemrow}>
                <div className={styles.iteminfo}>
                  <p className={styles.itemname}>{item.itemName}</p>
                  <p className={styles.meta}>
                    {SERVICE_CATEGORY_LABELS[item.category]} •{' '}
                    {SERVICE_TYPE_LABELS[item.serviceType]} • {item.quantity} &times; Rs.{' '}
                    {item.pricePerPiece}
                  </p>
                </div>
                <span className={styles.amount}>{formatPkrAmount(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className={styles.totals}>
            <div className={styles.totalrow}>
              <span>Subtotal</span>
              <strong>{formatPkrAmount(order.subtotal)}</strong>
            </div>
            {(order.discount || 0) > 0 && (
              <div className={[styles.totalrow, styles.discount].join(' ')}>
                <span>Discount</span>
                <strong>− {formatPkrAmount(order.discount)}</strong>
              </div>
            )}
            <div className={styles.totalrow}>
              <span>Delivery Charge</span>
              <strong>{formatPkrAmount(order.deliveryCharge)}</strong>
            </div>
            <div className={[styles.totalrow, styles.grand].join(' ')}>
              <span>Total Amount</span>
              <div>
                {billWasEdited && originalBillTotal !== order.totalAmount && (
                  <span className={styles.strike}>{formatPkrAmount(originalBillTotal)}</span>
                )}
                <span>{formatPkrAmount(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {billWasEdited && (
            <div className={styles.edits}>
              <div className={styles.sectionhead} style={{ marginBottom: 0 }}>
                <div className={styles.badges}>
                  <FileEdit className={styles.icon} />
                  <strong>Bill Updated ({order.billEdits.length})</strong>
                </div>
                <Badge color="amber">Updated</Badge>
              </div>
              {[...order.billEdits].reverse().map((edit, idx) => (
                <div key={idx} className={styles.editcard}>
                  <div className={styles.totalrow}>
                    <strong>
                      Old: {formatPkrAmount(edit.oldTotal)} &rarr; New:{' '}
                      {formatPkrAmount(edit.newTotal)}
                    </strong>
                    <span>{formatDateTime(edit.editedAt)}</span>
                  </div>
                  <p className={styles.meta}>
                    <strong>Reason:</strong> {edit.reason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className={styles.section}>
          <h2 className={styles.sectiontitle}>Pickup &amp; Address</h2>
          <div className={styles.pickup}>
            <div className={styles.pickuprow}>
              <Calendar className={styles.accenticon} />
              <div>
                <p className={styles.meta}>Pickup Date</p>
                <strong>{formatPickupDate(order.pickupDate)}</strong>
              </div>
            </div>
            <div className={styles.pickuprow}>
              <Clock className={styles.accenticon} />
              <div>
                <p className={styles.meta}>Time Slot</p>
                <strong>{formatSlotLabel(order.timeSlot)}</strong>
              </div>
            </div>
            <div className={styles.pickuprow}>
              <MapPin className={styles.accenticon} />
              <div>
                <p className={styles.meta}>Address</p>
                <p>{formatDhaAddress(order.address)}</p>
              </div>
            </div>
            <div className={styles.pickuprow}>
              <Phone className={styles.accenticon} />
              <div>
                <p className={styles.meta}>Contact Phone</p>
                <p>{order.contactPhone}</p>
              </div>
            </div>
            {order.instructions && (
              <div className={styles.note}>
                <strong>Instructions:</strong> {order.instructions}
              </div>
            )}
          </div>
        </Card>
      </div>

      <Modal
        open={cancelModalOpen}
        onClose={() => !cancelling && setCancelModalOpen(false)}
        title="Cancel This Order?"
        subtitle={order.orderNumber}
      >
        <p className={styles.meta}>
          Are you sure you want to cancel this pending order? Your reserved pickup slot (
          {formatPickupDate(order.pickupDate)}, {formatSlotLabel(order.timeSlot)}) will be released
          immediately.
        </p>

        <div className={styles.modalactions}>
          <Button
            variant="outline"
            disabled={cancelling}
            onClick={() => setCancelModalOpen(false)}
          >
            Keep Order
          </Button>
          <Button variant="danger" loading={cancelling} onClick={handleConfirmCancel}>
            Yes, Cancel Order
          </Button>
        </div>
      </Modal>
    </div>
  );
}
