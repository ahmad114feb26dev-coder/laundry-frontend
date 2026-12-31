import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  Bike,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  PackageCheck,
  Phone,
  RefreshCw,
  Truck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getRiderTasksApi,
  markOrderDeliveredApi,
  markOrderPickedUpApi,
  reportFailedAttemptApi,
  startOrderDeliveryApi,
} from '../../api/rider.api';
import {
  formatDateTime,
  formatPickupDate,
  formatSlotLabel,
  ORDER_STATUS_META,
} from '../../utils/orders';
import { formatDhaAddress } from '../../utils/roles';
import { formatPkrAmount } from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import styles from './RiderDashboard.module.css';

const AUTO_REFRESH_MS = 30 * 1000;

const RIDER_TABS = [
  { key: 'pickup', label: 'Pickups', icon: Truck },
  { key: 'delivery', label: 'Deliveries', icon: Bike },
  { key: 'completed', label: 'Completed', icon: PackageCheck },
];

const FAILED_REASON_PRESETS = [
  'Customer not available at home',
  'Phone switched off / no answer',
  'Gate closed, no response',
  'Customer asked to reschedule',
];

function buildWhatsAppUrl(phone, orderNumber) {
  const digits = String(phone || '').replace(/\D/g, '');
  const message = encodeURIComponent(
    `Assalam-o-Alaikum, I am your DHA Laundry rider for order ${orderNumber}.`
  );
  return `https://wa.me/${digits}?text=${message}`;
}

function buildGoogleMapsUrl(address) {
  const query = encodeURIComponent(`${formatDhaAddress(address)}, Lahore, Pakistan`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export default function RiderDashboard() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('pickup');
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({ pickup: 0, delivery: 0, completed: 0 });
  const [todaySummary, setTodaySummary] = useState({ cashCollected: 0, deliveredCount: 0 });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [moduleDisabled, setModuleDisabled] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null);
  const [deliverTask, setDeliverTask] = useState(null);
  const [cashInput, setCashInput] = useState('');
  const [failedTask, setFailedTask] = useState(null);
  const [failedReason, setFailedReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await getRiderTasksApi(activeTab);
        setModuleDisabled(false);
        setTasks(res.data?.tasks || []);
        setCounts(res.data?.counts || { pickup: 0, delivery: 0, completed: 0 });
        setTodaySummary(res.data?.todaySummary || { cashCollected: 0, deliveredCount: 0 });
      } catch (err) {
        if (err?.response?.data?.code === 'RIDER_MODULE_DISABLED') {
          setModuleDisabled(true);
        } else if (!silent) {
          setError(getErrorMessage(err, 'Failed to load assigned tasks'));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab]
  );

  useEffect(() => {
    fetchTasks({ silent: false });
  }, [fetchTasks]);

  useEffect(() => {
    if (moduleDisabled) return undefined;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchTasks({ silent: true });
      }
    }, AUTO_REFRESH_MS);

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        fetchTasks({ silent: true });
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [moduleDisabled, fetchTasks]);

  async function handleConfirmPrimaryAction() {
    if (!confirmAction || submitting) return;
    setSubmitting(true);
    try {
      if (confirmAction.type === 'pickup') {
        await markOrderPickedUpApi(confirmAction.task._id);
        toast.success(`Order ${confirmAction.task.orderNumber} marked as Picked Up`);
      } else if (confirmAction.type === 'start_delivery') {
        await startOrderDeliveryApi(confirmAction.task._id);
        toast.success(`Order ${confirmAction.task.orderNumber} is now Out for Delivery`);
      }
      setConfirmAction(null);
      await fetchTasks({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update order status'));
      setConfirmAction(null);
      await fetchTasks({ silent: true });
    } finally {
      setSubmitting(false);
    }
  }

  function openDeliverModal(task) {
    setDeliverTask(task);
    setCashInput(task.paymentStatus === 'paid' ? '0' : String(task.totalAmount));
  }

  async function handleConfirmDelivered(e) {
    e.preventDefault();
    if (!deliverTask || submitting) return;

    const trimmed = String(cashInput).trim();
    if (!/^\d+$/.test(trimmed)) {
      toast.error('Enter a valid whole PKR cash amount');
      return;
    }

    const amount = Number(trimmed);
    if (deliverTask.paymentStatus !== 'paid' && amount !== deliverTask.totalAmount) {
      toast.error(
        `Please confirm the exact COD amount of ${formatPkrAmount(deliverTask.totalAmount)}`
      );
      return;
    }

    setSubmitting(true);
    try {
      await markOrderDeliveredApi(deliverTask._id, amount);
      toast.success(`Order ${deliverTask.orderNumber} delivered & COD confirmed!`);
      setDeliverTask(null);
      await fetchTasks({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not complete delivery'));
      if (err?.response?.status === 409) {
        setDeliverTask(null);
        await fetchTasks({ silent: true });
      }
    } finally {
      setSubmitting(false);
    }
  }

  function openFailedModal(task) {
    setFailedTask(task);
    setFailedReason('Customer not available at home');
  }

  async function handleSubmitFailedAttempt(e) {
    e.preventDefault();
    if (!failedTask || submitting) return;
    if (failedReason.trim().length < 3) {
      toast.error('Please enter a reason (at least 3 characters)');
      return;
    }

    setSubmitting(true);
    try {
      await reportFailedAttemptApi(failedTask._id, failedReason.trim());
      toast.success(`Attempt logged for ${failedTask.orderNumber}`);
      setFailedTask(null);
      setFailedReason('');
      await fetchTasks({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to record attempt'));
    } finally {
      setSubmitting(false);
    }
  }

  if (moduleDisabled) {
    return (
      <Card className={styles.state}>
        <AlertTriangle className={styles.accenticon} />
        <h1 className={styles.ordernum}>Rider Dispatch Disabled</h1>
        <p className={styles.statlabel}>
          The rider module is currently switched off in system settings. Contact DHA Laundry Admin
          for updates.
        </p>
      </Card>
    );
  }

  return (
    <div className={styles.page}>
      <Card className={styles.banner}>
        <div className={styles.bannertop}>
          <div>
            <div className={styles.pill}>
              <Bike className={styles.icon} />
              <span>Rider Duty Portal</span>
            </div>
            <h1 className={styles.name}>{user?.name}</h1>
          </div>

          <button
            type="button"
            onClick={() => fetchTasks({ silent: true })}
            disabled={refreshing}
            aria-label="Refresh tasks"
            className={styles.refresh}
          >
            <RefreshCw className={[styles.icon, refreshing ? styles.spin : ''].join(' ')} />
            <span>Refresh</span>
          </button>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <p className={styles.statlabel}>Today&apos;s COD Cash</p>
            <p className={[styles.statvalue, styles.cash].join(' ')}>
              {formatPkrAmount(todaySummary.cashCollected)}
            </p>
          </div>
          <div className={styles.stat}>
            <p className={styles.statlabel}>Delivered Today</p>
            <p className={styles.statvalue}>
              {todaySummary.deliveredCount} {todaySummary.deliveredCount === 1 ? 'order' : 'orders'}
            </p>
          </div>
        </div>
      </Card>

      <div role="tablist" aria-label="Rider task tabs" className={styles.tabs}>
        {RIDER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          const badgeCount = counts[tab.key] ?? 0;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={[styles.tab, isActive ? styles.tabactive : ''].filter(Boolean).join(' ')}
            >
              <span className={styles.tabrow}>
                <Icon className={styles.icon} />
                <span>{tab.label}</span>
              </span>
              <span
                className={[styles.count, isActive ? styles.countactive : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                {badgeCount}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className={styles.grid} aria-label="Loading tasks">
          {[1, 2, 3].map((i) => (
            <Card key={i} className={styles.skeleton}>
              <div className={styles.bar} style={{ width: '40%' }} />
              <div className={styles.bar} style={{ width: '80%' }} />
              <div className={styles.bar} style={{ width: '100%', height: '2.5rem' }} />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className={styles.state}>
          <AlertCircle className={styles.accenticon} />
          <p className={styles.ordernum}>{error}</p>
          <Button variant="outline" size="sm" onClick={() => fetchTasks()}>
            <RefreshCw className={styles.icon} />
            <span>Retry</span>
          </Button>
        </Card>
      ) : tasks.length === 0 ? (
        <Card className={styles.state}>
          <CheckCircle2 className={styles.accenticon} />
          <h2 className={styles.ordernum}>
            {activeTab === 'pickup'
              ? 'No pickups assigned'
              : activeTab === 'delivery'
                ? 'No deliveries assigned'
                : 'No completed tasks yet'}
          </h2>
          <p className={styles.completedfoot} style={{ borderTop: 'none', paddingTop: 0 }}>
            Auto-refreshes every 30 seconds when new orders are assigned to you.
          </p>
        </Card>
      ) : (
        <div className={styles.grid}>
          {tasks.map((task) => {
            const statusMeta = ORDER_STATUS_META[task.status] || {
              label: task.status,
              color: 'slate',
            };
            const isCompleted = activeTab === 'completed';

            return (
              <Card key={task._id} className={styles.card}>
                <div className={styles.page}>
                  <div className={styles.cardhead}>
                    <div>
                      <div className={styles.badges}>
                        <span className={styles.ordernum}>{task.orderNumber}</span>
                        <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                      </div>
                      <p className={styles.customer}>{task.customerName}</p>
                    </div>

                    <div className={styles.right}>
                      <p className={styles.amount}>{formatPkrAmount(task.totalAmount)}</p>
                      <Badge color={task.paymentStatus === 'paid' ? 'emerald' : 'amber'}>
                        {task.paymentStatus === 'paid' ? 'Paid' : 'COD Unpaid'}
                      </Badge>
                    </div>
                  </div>

                  <div className={styles.details}>
                    <div className={styles.detailrow}>
                      <MapPin className={styles.accenticon} />
                      <span>{formatDhaAddress(task.address)}</span>
                    </div>
                    <div className={styles.detailrow}>
                      <Calendar className={styles.accenticon} />
                      <span>
                        {formatPickupDate(task.pickupDate)} • {formatSlotLabel(task.timeSlot)} •{' '}
                        <strong>{task.itemsCount} pcs</strong>
                      </span>
                    </div>
                    {task.instructions && (
                      <p className={styles.note}>
                        <strong>Note:</strong> {task.instructions}
                      </p>
                    )}
                  </div>

                  {task.failedAttempts?.length > 0 && (
                    <div className={styles.failed}>
                      <strong>Previous attempt ({task.failedAttempts.length}):</strong>{' '}
                      {task.failedAttempts[task.failedAttempts.length - 1].reason}
                    </div>
                  )}
                </div>

                {!isCompleted ? (
                  <div className={styles.actions}>
                    <div className={styles.contacts}>
                      {task.contactPhone && (
                        <a href={`tel:${task.contactPhone}`} className={styles.contactbtn}>
                          <Phone className={styles.icon} />
                          <span>Call</span>
                        </a>
                      )}
                      {task.contactPhone && (
                        <a
                          href={buildWhatsAppUrl(task.contactPhone, task.orderNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={[styles.contactbtn, styles.whatsapp].join(' ')}
                        >
                          <MessageCircle className={styles.icon} />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <a
                        href={buildGoogleMapsUrl(task.address)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={[styles.contactbtn, styles.maps].join(' ')}
                      >
                        <Navigation className={styles.icon} />
                        <span>Maps</span>
                      </a>
                    </div>

                    {task.status === 'confirmed' && (
                      <Button
                        size="lg"
                        fullWidth
                        onClick={() => setConfirmAction({ type: 'pickup', task })}
                      >
                        <CheckCircle2 className={styles.icon} />
                        <span>Mark Picked Up</span>
                      </Button>
                    )}

                    {task.status === 'ready' && (
                      <Button
                        size="lg"
                        fullWidth
                        onClick={() => setConfirmAction({ type: 'start_delivery', task })}
                      >
                        <Bike className={styles.icon} />
                        <span>Start Delivery</span>
                      </Button>
                    )}

                    {task.status === 'out_for_delivery' && (
                      <Button size="lg" fullWidth onClick={() => openDeliverModal(task)}>
                        <Banknote className={styles.icon} />
                        <span>
                          Mark Delivered (
                          {task.paymentStatus === 'paid'
                            ? 'Already Paid'
                            : `Collect ${formatPkrAmount(task.totalAmount)}`}
                          )
                        </span>
                      </Button>
                    )}

                    <Button
                      variant="dangerOutline"
                      size="md"
                      fullWidth
                      onClick={() => openFailedModal(task)}
                    >
                      <XCircle className={styles.icon} />
                      <span>Customer Not Available</span>
                    </Button>
                  </div>
                ) : (
                  <div className={styles.completedfoot}>
                    <span>
                      {task.deliveredAt
                        ? `Delivered: ${formatDateTime(task.deliveredAt)}`
                        : task.pickedUpAt
                          ? `Picked up: ${formatDateTime(task.pickedUpAt)}`
                          : `Updated: ${formatDateTime(task.updatedAt)}`}
                    </span>
                    {task.cashCollected > 0 && (
                      <span className={styles.cod}>
                        COD Collected: {formatPkrAmount(task.cashCollected)}
                      </span>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(confirmAction)}
        onClose={() => !submitting && setConfirmAction(null)}
        title={confirmAction?.type === 'pickup' ? 'Confirm Order Pickup?' : 'Start Delivery Now?'}
        subtitle={
          confirmAction
            ? `${confirmAction.task.orderNumber} • ${confirmAction.task.customerName}`
            : ''
        }
      >
        <p>
          {confirmAction?.type === 'pickup'
            ? 'Confirm that you have collected the laundry bag from the customer.'
            : 'Confirm that you have left the facility and are on your way to deliver this order.'}
        </p>

        <div className={styles.modalactions}>
          <Button variant="outline" disabled={submitting} onClick={() => setConfirmAction(null)}>
            Cancel
          </Button>
          <Button loading={submitting} disabled={submitting} onClick={handleConfirmPrimaryAction}>
            {confirmAction?.type === 'pickup' ? 'Yes, Picked Up' : 'Yes, Start Delivery'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(deliverTask)}
        onClose={() => !submitting && setDeliverTask(null)}
        title="Confirm Delivery & COD Cash"
        subtitle={deliverTask ? `${deliverTask.orderNumber} • ${deliverTask.customerName}` : ''}
      >
        {deliverTask && (
          <form onSubmit={handleConfirmDelivered}>
            <div className={styles.modalbox}>
              <div className={styles.modalrow}>
                <span>Order Total:</span>
                <strong>{formatPkrAmount(deliverTask.totalAmount)}</strong>
              </div>
              <p>
                {deliverTask.paymentStatus === 'paid'
                  ? 'This order is already marked as Paid. Enter 0 for COD cash.'
                  : 'Collect the exact cash amount from the customer before confirming.'}
              </p>
            </div>

            <div className={styles.field}>
              <label htmlFor="cash-collected">
                <strong>Cash Collected (PKR) *</strong>
              </label>
              <input
                id="cash-collected"
                type="text"
                inputMode="numeric"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                className={styles.input}
              />
            </div>

            <div className={styles.modalactions}>
              <Button variant="outline" disabled={submitting} onClick={() => setDeliverTask(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting} disabled={submitting}>
                Confirm Delivered
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(failedTask)}
        onClose={() => !submitting && setFailedTask(null)}
        title="Customer Not Available"
        subtitle={failedTask ? `${failedTask.orderNumber} • ${failedTask.customerName}` : ''}
      >
        <form onSubmit={handleSubmitFailedAttempt}>
          <div className={styles.presets}>
            {FAILED_REASON_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setFailedReason(preset)}
                className={[styles.preset, failedReason === preset ? styles.presetactive : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className={styles.field}>
            <label htmlFor="failed-reason">
              <strong>Reason *</strong>
            </label>
            <textarea
              id="failed-reason"
              rows={3}
              maxLength={300}
              required
              value={failedReason}
              onChange={(e) => setFailedReason(e.target.value)}
              placeholder="Explain why pickup or delivery could not be completed..."
              className={styles.textarea}
            />
          </div>

          <div className={styles.modalactions}>
            <Button variant="outline" disabled={submitting} onClick={() => setFailedTask(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={submitting} disabled={submitting}>
              Report Failed Attempt
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
