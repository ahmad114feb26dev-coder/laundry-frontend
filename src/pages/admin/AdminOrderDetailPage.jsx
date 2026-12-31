import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bike,
  Calendar,
  Check,
  Clock,
  FileEdit,
  History,
  Loader2,
  MapPin,
  Minus,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  assignRiderToOrderApi,
  editAdminOrderBillApi,
  getAdminOrderByIdApi,
  updateAdminOrderPaymentApi,
  updateAdminOrderStatusApi,
} from '../../api/adminOrder.api';
import { getUsersApi } from '../../api/admin.api';
import { getPublicServicesApi } from '../../api/service.api';
import {
  ALLOWED_STATUS_TRANSITIONS,
  BILL_EDITABLE_STATUSES,
  formatDateTime,
  formatPickupDate,
  formatSlotLabel,
  ORDER_STATUS_META,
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
import styles from './AdminOrderDetailPage.module.css';

export default function AdminOrderDetailPage() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedStatus, setSelectedStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const [updatingPayment, setUpdatingPayment] = useState(false);

  const [activeRiders, setActiveRiders] = useState([]);
  const [riderModuleEnabled, setRiderModuleEnabled] = useState(true);
  const [pickupRiderSelection, setPickupRiderSelection] = useState('');
  const [deliveryRiderSelection, setDeliveryRiderSelection] = useState('');
  const [assigningLeg, setAssigningLeg] = useState(null);

  const [editMode, setEditMode] = useState(false);
  const [catalogServices, setCatalogServices] = useState([]);
  const [draftItems, setDraftItems] = useState([]);
  const [draftDiscount, setDraftDiscount] = useState('0');
  const [draftReason, setDraftReason] = useState('');
  const [serviceToAddId, setServiceToAddId] = useState('');
  const [billConfirmOpen, setBillConfirmOpen] = useState(false);
  const [savingBill, setSavingBill] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminOrderByIdApi(id);
      const loaded = res.data?.order || null;
      setOrder(loaded);
      setPickupRiderSelection(loaded?.pickupRiderId?._id || '');
      setDeliveryRiderSelection(loaded?.deliveryRiderId?._id || '');
      const nextOptions = loaded ? ALLOWED_STATUS_TRANSITIONS[loaded.status] || [] : [];
      setSelectedStatus(nextOptions[0] || '');
      setStatusNote('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load order details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    let active = true;
    async function loadActiveRiders() {
      try {
        const res = await getUsersApi({ role: 'rider', status: 'active', limit: 50 });
        if (active) {
          setActiveRiders(res.data?.users || []);
        }
      } catch {
        // Ignore if riders list cannot be loaded
      }
    }
    loadActiveRiders();
    return () => {
      active = false;
    };
  }, []);

  async function handleAssignRider(leg) {
    if (!order || assigningLeg) return;
    const riderId = (leg === 'pickup' ? pickupRiderSelection : deliveryRiderSelection) || null;
    setAssigningLeg(leg);
    try {
      const res = await assignRiderToOrderApi(order._id, { leg, riderId });
      const updated = res.data?.order;
      setOrder(updated);
      setPickupRiderSelection(updated?.pickupRiderId?._id || '');
      setDeliveryRiderSelection(updated?.deliveryRiderId?._id || '');
      toast.success(res.message || 'Rider assignment updated');
    } catch (err) {
      if (err?.response?.data?.code === 'RIDER_MODULE_DISABLED') {
        setRiderModuleEnabled(false);
        toast.error('Rider module is currently disabled in server config');
      } else {
        toast.error(getErrorMessage(err, 'Failed to assign rider'));
      }
    } finally {
      setAssigningLeg(null);
    }
  }

  const allowedNextStatuses = useMemo(
    () => (order ? ALLOWED_STATUS_TRANSITIONS[order.status] || [] : []),
    [order]
  );

  const canEditBill = Boolean(order && BILL_EDITABLE_STATUSES.includes(order.status));
  const isTerminal = Boolean(order && (order.status === 'delivered' || order.status === 'cancelled'));

  async function submitStatusUpdate() {
    if (!order || !selectedStatus) return;

    if (selectedStatus === 'cancelled' && statusNote.trim().length < 3) {
      toast.error('Please enter a cancellation reason (at least 3 characters)');
      return;
    }

    setUpdatingStatus(true);
    try {
      const res = await updateAdminOrderStatusApi(order._id, {
        status: selectedStatus,
        note: statusNote.trim(),
        version: order.version,
      });
      const updated = res.data?.order;
      setOrder(updated);
      const nextOptions = ALLOWED_STATUS_TRANSITIONS[updated.status] || [];
      setSelectedStatus(nextOptions[0] || '');
      setStatusNote('');
      setCancelConfirmOpen(false);
      setEditMode(false);
      toast.success(res.message || 'Order status updated');
    } catch (err) {
      const code = err?.response?.data?.code;
      toast.error(getErrorMessage(err, 'Could not update status'));
      if (code === 'VERSION_CONFLICT') {
        await loadOrder();
      }
    } finally {
      setUpdatingStatus(false);
    }
  }

  function handleStatusFormSubmit(e) {
    e.preventDefault();
    if (!selectedStatus) return;

    if (selectedStatus === 'cancelled') {
      if (statusNote.trim().length < 3) {
        toast.error('Cancellation reason is required (minimum 3 characters)');
        return;
      }
      setCancelConfirmOpen(true);
      return;
    }

    submitStatusUpdate();
  }

  async function handleTogglePayment() {
    if (!order || order.status === 'cancelled') return;
    const nextPaymentStatus = order.paymentStatus === 'paid' ? 'unpaid' : 'paid';
    setUpdatingPayment(true);
    try {
      const res = await updateAdminOrderPaymentApi(order._id, {
        paymentStatus: nextPaymentStatus,
        version: order.version,
      });
      setOrder(res.data?.order);
      toast.success(`Payment marked as ${nextPaymentStatus}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update payment status'));
      if (err?.response?.data?.code === 'VERSION_CONFLICT') {
        await loadOrder();
      }
    } finally {
      setUpdatingPayment(false);
    }
  }

  async function openBillEditor() {
    if (!order) return;
    setDraftItems(
      (order.items || []).map((item) => ({
        serviceId: String(item.serviceId),
        itemName: item.itemName,
        serviceType: item.serviceType,
        category: item.category,
        pricePerPiece: item.pricePerPiece,
        quantity: item.quantity,
        isExisting: true,
      }))
    );
    setDraftDiscount(String(order.discount || 0));
    setDraftReason('');
    setServiceToAddId('');
    setEditMode(true);

    if (catalogServices.length === 0) {
      try {
        const res = await getPublicServicesApi();
        setCatalogServices(res.data?.services || []);
      } catch {
        toast.error('Could not load services catalog for adding new items');
      }
    }
  }

  function updateDraftItemQty(serviceId, nextQty) {
    const clamped = Math.max(1, Math.min(100, nextQty));
    setDraftItems((prev) =>
      prev.map((item) => (item.serviceId === serviceId ? { ...item, quantity: clamped } : item))
    );
  }

  function removeDraftItem(serviceId) {
    if (draftItems.length <= 1) {
      toast.error('Order must have at least 1 item');
      return;
    }
    setDraftItems((prev) => prev.filter((item) => item.serviceId !== serviceId));
  }

  function addCatalogItemToDraft() {
    if (!serviceToAddId) return;
    const already = draftItems.find((i) => i.serviceId === serviceToAddId);
    if (already) {
      updateDraftItemQty(serviceToAddId, already.quantity + 1);
      setServiceToAddId('');
      return;
    }
    const srv = catalogServices.find((s) => s._id === serviceToAddId);
    if (!srv) return;
    setDraftItems((prev) => [
      ...prev,
      {
        serviceId: srv._id,
        itemName: srv.itemName,
        serviceType: srv.serviceType,
        category: srv.category,
        pricePerPiece: srv.pricePerPiece,
        quantity: 1,
        isExisting: false,
      },
    ]);
    setServiceToAddId('');
  }

  const draftSubtotal = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.pricePerPiece * item.quantity, 0),
    [draftItems]
  );

  const parsedDiscount = useMemo(() => {
    const trimmed = String(draftDiscount).trim();
    if (trimmed === '') return 0;
    if (!/^\d+$/.test(trimmed)) return NaN;
    return Number(trimmed);
  }, [draftDiscount]);

  const draftTotal = useMemo(() => {
    if (!order || Number.isNaN(parsedDiscount)) return 0;
    return Math.max(0, draftSubtotal - parsedDiscount + order.deliveryCharge);
  }, [order, draftSubtotal, parsedDiscount]);

  function handleValidateAndConfirmBillEdit(e) {
    e.preventDefault();
    if (draftItems.length === 0) {
      toast.error('Order must contain at least one item');
      return;
    }
    if (Number.isNaN(parsedDiscount) || parsedDiscount < 0) {
      toast.error('Discount must be a valid whole PKR amount');
      return;
    }
    if (parsedDiscount > draftSubtotal) {
      toast.error(`Discount cannot exceed subtotal (${formatPkrAmount(draftSubtotal)})`);
      return;
    }
    if (draftReason.trim().length < 3) {
      toast.error('Please enter a reason for editing the bill (min 3 characters)');
      return;
    }
    setBillConfirmOpen(true);
  }

  async function submitBillEdit() {
    if (!order) return;
    setSavingBill(true);
    try {
      const res = await editAdminOrderBillApi(order._id, {
        items: draftItems.map((i) => ({ serviceId: i.serviceId, quantity: i.quantity })),
        discount: parsedDiscount,
        reason: draftReason.trim(),
        version: order.version,
      });
      setOrder(res.data?.order);
      setBillConfirmOpen(false);
      setEditMode(false);
      toast.success('Order bill updated successfully');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update bill'));
      if (err?.response?.data?.code === 'VERSION_CONFLICT') {
        setBillConfirmOpen(false);
        setEditMode(false);
        await loadOrder();
      }
    } finally {
      setSavingBill(false);
    }
  }

  if (loading) {
    return (
      <div className={styles.loading}>
        <Loader2 className={styles.spinner} />
        <span>Loading order...</span>
      </div>
    );
  }

  if (error || !order) {
    return (
      <Card className={styles.notfound}>
        <AlertCircle className={styles.notfoundicon} />
        <h1 className={styles.notfoundtitle}>Order Not Found</h1>
        <p className={styles.notfoundsub}>{error || 'Unable to find order'}</p>
        <div className={styles.notfoundactions}>
          <Button variant="outline" size="sm" onClick={loadOrder}>
            <RefreshCw className={styles.icon} />
            <span>Retry</span>
          </Button>
          <Link to="/admin/orders" className={styles.backprimary}>
            Back to Orders
          </Link>
        </div>
      </Card>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.status] || { label: order.status, color: 'slate' };

  return (
    <div className={styles.page}>
      <div className={[styles.invoicehead, 'printonly'].join(' ')}>
        <div className={styles.invoicerow}>
          <div>
            <h1 className={styles.brandtitle}>DHA Laundry</h1>
            <p className={styles.brandsub}>Doorstep Pickup &amp; Delivery — DHA Phases 1–4</p>
          </div>
          <div className={styles.invoiceright}>
            <p className={styles.invoicenum}>INVOICE #{order.orderNumber}</p>
            <p className={styles.brandsub}>Date: {formatDateTime(order.createdAt)}</p>
          </div>
        </div>
      </div>

      <div className={[styles.topbar, 'noprint'].join(' ')}>
        <Link to="/admin/orders" className={styles.backlink}>
          <ArrowLeft className={styles.icon} />
          <span>Back to Orders</span>
        </Link>

        <div className={styles.topactions}>
          <Button variant="outline" size="sm" onClick={loadOrder}>
            <RefreshCw className={styles.icon} />
            <span>Refresh</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className={styles.icon} />
            <span>Print Invoice</span>
          </Button>
        </div>
      </div>

      <Card className={styles.headercard}>
        <div className={styles.headerrow}>
          <div>
            <div className={styles.badges}>
              <h1 className={styles.ordernum}>{order.orderNumber}</h1>
              <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
              <Badge color={order.paymentStatus === 'paid' ? 'emerald' : 'amber'}>
                COD • {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
              </Badge>
            </div>
            <p className={styles.meta}>
              Placed {formatDateTime(order.createdAt)} • Version #{order.version}
              {order.deliveredAt ? ` • Delivered ${formatDateTime(order.deliveredAt)}` : ''}
            </p>
          </div>

          <div className={[styles.topactions, 'noprint'].join(' ')}>
            <Button
              variant={order.paymentStatus === 'paid' ? 'outline' : 'primary'}
              size="sm"
              loading={updatingPayment}
              disabled={order.status === 'cancelled'}
              onClick={handleTogglePayment}
            >
              <Wallet className={styles.icon} />
              <span>{order.paymentStatus === 'paid' ? 'Mark Unpaid' : 'Mark COD Paid'}</span>
            </Button>
          </div>
        </div>
      </Card>

      <div className={styles.layout}>
        <div className={styles.column}>
          <Card className={styles.card}>
            <div className={styles.cardhead}>
              <div>
                <h2 className={styles.cardtitle}>Order Items &amp; Bill</h2>
                <p className={styles.cardsub}>
                  {canEditBill
                    ? 'Bill editing enabled (clothes counted at pickup/processing)'
                    : 'Bill edits are only allowed during Picked Up or Processing'}
                </p>
              </div>
              {canEditBill && !editMode && (
                <Button variant="outline" size="sm" onClick={openBillEditor} className="noprint">
                  <FileEdit className={styles.icon} />
                  <span>Edit Bill</span>
                </Button>
              )}
            </div>

            {!editMode ? (
              <>
                <div className={styles.itemlist}>
                  {(order.items || []).map((item, idx) => (
                    <div key={`${item.serviceId}-${idx}`} className={styles.itemrow}>
                      <div className={styles.iteminfo}>
                        <p className={styles.itemname}>{item.itemName}</p>
                        <p className={styles.itemmeta}>
                          {SERVICE_CATEGORY_LABELS[item.category]} •{' '}
                          {SERVICE_TYPE_LABELS[item.serviceType]} • {item.quantity} &times; Rs.{' '}
                          {item.pricePerPiece}
                        </p>
                      </div>
                      <span className={styles.itemprice}>{formatPkrAmount(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <div className={styles.summary}>
                  <div className={styles.sumrow}>
                    <span>Subtotal</span>
                    <span className={styles.sumval}>{formatPkrAmount(order.subtotal)}</span>
                  </div>
                  {(order.discount || 0) > 0 && (
                    <div className={styles.discountrow}>
                      <span>Discount</span>
                      <span>− {formatPkrAmount(order.discount)}</span>
                    </div>
                  )}
                  <div className={styles.sumrow}>
                    <span>Delivery Charge</span>
                    <span className={styles.sumval}>{formatPkrAmount(order.deliveryCharge)}</span>
                  </div>
                  <div className={styles.totalrow}>
                    <span>Total Amount</span>
                    <span>{formatPkrAmount(order.totalAmount)}</span>
                  </div>
                </div>
              </>
            ) : (
              <form
                onSubmit={handleValidateAndConfirmBillEdit}
                className={[styles.editform, 'noprint'].join(' ')}
              >
                <div className={styles.draftlist}>
                  {draftItems.map((item) => (
                    <div key={item.serviceId} className={styles.draftrow}>
                      <div className={styles.draftinfo}>
                        <p className={styles.itemname}>{item.itemName}</p>
                        <p className={styles.itemmeta}>
                          Rs. {item.pricePerPiece} / pc
                          {item.isExisting ? ' (original rate)' : ' (current rate)'}
                        </p>
                      </div>

                      <div className={styles.draftcontrols}>
                        <div className={styles.stepper}>
                          <button
                            type="button"
                            onClick={() => updateDraftItemQty(item.serviceId, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label={`Decrease ${item.itemName} quantity`}
                            className={styles.stepbtn}
                          >
                            <Minus className={styles.smallicon} />
                          </button>
                          <span className={styles.stepqty}>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateDraftItemQty(item.serviceId, item.quantity + 1)}
                            disabled={item.quantity >= 100}
                            aria-label={`Increase ${item.itemName} quantity`}
                            className={[styles.stepbtn, styles.stepplus].join(' ')}
                          >
                            <Plus className={styles.smallicon} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeDraftItem(item.serviceId)}
                          aria-label={`Remove ${item.itemName}`}
                          className={styles.removebtn}
                        >
                          <Trash2 className={styles.icon} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className={styles.field}>
                  <label htmlFor="add-service-select" className={styles.label}>
                    Add Another Service (Current Price)
                  </label>
                  <div className={styles.additemrow}>
                    <select
                      id="add-service-select"
                      value={serviceToAddId}
                      onChange={(e) => setServiceToAddId(e.target.value)}
                      className={styles.control}
                    >
                      <option value="">Select service to add...</option>
                      {catalogServices.map((srv) => (
                        <option key={srv._id} value={srv._id}>
                          {srv.itemName} ({SERVICE_CATEGORY_LABELS[srv.category]} •{' '}
                          {SERVICE_TYPE_LABELS[srv.serviceType]}) — Rs. {srv.pricePerPiece}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!serviceToAddId}
                      onClick={addCatalogItemToDraft}
                    >
                      Add Item
                    </Button>
                  </div>
                </div>

                <div className={styles.editgrid}>
                  <div className={styles.field}>
                    <label htmlFor="bill-discount" className={styles.label}>
                      Discount (PKR, max {formatPkrAmount(draftSubtotal)})
                    </label>
                    <input
                      id="bill-discount"
                      type="text"
                      inputMode="numeric"
                      value={draftDiscount}
                      onChange={(e) => setDraftDiscount(e.target.value)}
                      className={styles.control}
                    />
                  </div>
                  <div className={styles.previewbox}>
                    <div className={styles.previewold}>
                      <span>Old Total:</span>
                      <span className={styles.strong}>{formatPkrAmount(order.totalAmount)}</span>
                    </div>
                    <div className={styles.previewnew}>
                      <span>New Total:</span>
                      <span>{formatPkrAmount(draftTotal)}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="bill-reason" className={styles.label}>
                    Reason for Bill Edit <span className={styles.required}>*</span>
                  </label>
                  <textarea
                    id="bill-reason"
                    rows={2}
                    maxLength={300}
                    required
                    value={draftReason}
                    onChange={(e) => setDraftReason(e.target.value)}
                    placeholder="e.g. Recounted 5 shirts instead of 3 at pickup, added 1 blanket..."
                    className={styles.textarea}
                  />
                </div>

                <div className={styles.formactions}>
                  <Button variant="outline" size="sm" onClick={() => setEditMode(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm">
                    Review &amp; Save Bill
                  </Button>
                </div>
              </form>
            )}
          </Card>

          {order.billEdits?.length > 0 && (
            <Card className={styles.card}>
              <div className={styles.sectionhead}>
                <History className={styles.brandicon} />
                <h2 className={styles.cardtitle}>Bill Edit History ({order.billEdits.length})</h2>
              </div>

              <div className={styles.historylist}>
                {[...order.billEdits].reverse().map((edit, idx) => (
                  <div key={idx} className={styles.historyitem}>
                    <div className={styles.historytop}>
                      <span className={styles.historydiff}>
                        {formatPkrAmount(edit.oldTotal)} &rarr; {formatPkrAmount(edit.newTotal)}
                      </span>
                      <span className={styles.historytime}>{formatDateTime(edit.editedAt)}</span>
                    </div>
                    <p className={styles.historyreason}>
                      <span className={styles.strong}>Reason:</span> {edit.reason}
                    </p>
                    <p className={styles.historymeta}>
                      Edited by {edit.editedBy?.name || 'Admin'}
                      {edit.newDiscount !== edit.oldDiscount
                        ? ` • Discount: Rs. ${edit.oldDiscount || 0} → Rs. ${edit.newDiscount || 0}`
                        : ''}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className={styles.column}>
          <Card className={[styles.card, 'noprint'].join(' ')}>
            <div className={styles.sectionhead}>
              <h2 className={styles.cardtitle}>Update Order Status</h2>
            </div>

            {isTerminal || allowedNextStatuses.length === 0 ? (
              <p className={styles.lockedbox}>
                This order is <span className={styles.strong}>{order.status}</span> and can no
                longer change status.
              </p>
            ) : (
              <form onSubmit={handleStatusFormSubmit} className={styles.statusform}>
                <div className={styles.field}>
                  <label htmlFor="next-status" className={styles.label}>
                    Next Valid Status
                  </label>
                  <select
                    id="next-status"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className={styles.control}
                  >
                    {allowedNextStatuses.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_META[st]?.label || st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="status-note" className={styles.label}>
                    {selectedStatus === 'cancelled'
                      ? 'Cancellation Reason *'
                      : 'Status Note (Optional)'}
                  </label>
                  <textarea
                    id="status-note"
                    rows={2}
                    maxLength={300}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder={
                      selectedStatus === 'cancelled'
                        ? 'Required: explain why this order is being cancelled...'
                        : 'Optional note saved to status timeline...'
                    }
                    className={styles.textarea}
                  />
                </div>

                <Button
                  type="submit"
                  fullWidth
                  variant={selectedStatus === 'cancelled' ? 'danger' : 'primary'}
                  loading={updatingStatus}
                >
                  {selectedStatus === 'cancelled'
                    ? 'Cancel Order'
                    : `Move to ${ORDER_STATUS_META[selectedStatus]?.label || selectedStatus}`}
                </Button>
              </form>
            )}
          </Card>

          {riderModuleEnabled && (
            <Card className={[styles.ridercard, 'noprint'].join(' ')}>
              <div className={styles.riderhead}>
                <div className={styles.riderheadleft}>
                  <Bike className={styles.brandicon} />
                  <h2 className={styles.cardtitle}>Rider Assignment</h2>
                </div>
                {order.cashCollected > 0 && (
                  <Badge color="emerald">Cash: {formatPkrAmount(order.cashCollected)}</Badge>
                )}
              </div>

              <div className={styles.legblock}>
                <div className={styles.leghead}>
                  <label htmlFor="pickup-rider-select" className={styles.label}>
                    Pickup Rider
                  </label>
                  <span className={styles.legstate}>
                    {order.status === 'confirmed'
                      ? 'Editable now'
                      : order.pickupRiderId?.name || 'Not assigned'}
                  </span>
                </div>
                {order.status === 'confirmed' ? (
                  <div className={styles.legrow}>
                    <select
                      id="pickup-rider-select"
                      value={pickupRiderSelection}
                      onChange={(e) => setPickupRiderSelection(e.target.value)}
                      className={styles.control}
                    >
                      <option value="">Unassigned</option>
                      {activeRiders.map((rider) => (
                        <option key={rider._id} value={rider._id}>
                          {rider.name} ({rider.phone})
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      loading={assigningLeg === 'pickup'}
                      onClick={() => handleAssignRider('pickup')}
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <p className={styles.leginfo}>
                    {order.pickupRiderId
                      ? `${order.pickupRiderId.name} (${order.pickupRiderId.phone})`
                      : 'Assign pickup rider once order is Confirmed.'}
                  </p>
                )}
              </div>

              <div className={styles.legblock}>
                <div className={styles.leghead}>
                  <label htmlFor="delivery-rider-select" className={styles.label}>
                    Delivery Rider
                  </label>
                  <span className={styles.legstate}>
                    {order.status === 'ready'
                      ? 'Editable now'
                      : order.deliveryRiderId?.name || 'Not assigned'}
                  </span>
                </div>
                {order.status === 'ready' ? (
                  <div className={styles.legrow}>
                    <select
                      id="delivery-rider-select"
                      value={deliveryRiderSelection}
                      onChange={(e) => setDeliveryRiderSelection(e.target.value)}
                      className={styles.control}
                    >
                      <option value="">Unassigned</option>
                      {activeRiders.map((rider) => (
                        <option key={rider._id} value={rider._id}>
                          {rider.name} ({rider.phone})
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      loading={assigningLeg === 'delivery'}
                      onClick={() => handleAssignRider('delivery')}
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <p className={styles.leginfo}>
                    {order.deliveryRiderId
                      ? `${order.deliveryRiderId.name} (${order.deliveryRiderId.phone})`
                      : 'Assign delivery rider once order is Ready.'}
                  </p>
                )}
              </div>
            </Card>
          )}

          {order.failedAttempts?.length > 0 && (
            <Card className={styles.failedcard}>
              <div className={styles.sectionhead}>
                <AlertTriangle className={styles.failedicon} />
                <h2 className={styles.failedtitle}>
                  Failed Rider Attempts ({order.failedAttempts.length})
                </h2>
              </div>
              <div className={styles.failedlist}>
                {[...order.failedAttempts].reverse().map((attempt, idx) => (
                  <div key={idx} className={styles.faileditem}>
                    <div className={styles.failedtop}>
                      <Badge color="rose">
                        {attempt.leg === 'pickup' ? 'Pickup Failed' : 'Delivery Failed'}
                      </Badge>
                      <span className={styles.historytime}>{formatDateTime(attempt.at)}</span>
                    </div>
                    <p className={styles.failedreason}>{attempt.reason}</p>
                    <p className={styles.failedrider}>
                      Rider: {attempt.riderId?.name || 'Rider'}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className={styles.card}>
            <div className={styles.sectionhead}>
              <h2 className={styles.cardtitle}>Customer &amp; Pickup</h2>
            </div>
            <div className={styles.infolist}>
              <div className={styles.inforow}>
                <User className={styles.brandicon} />
                <div className={styles.infotext}>
                  <p className={styles.infoname}>{order.customerId?.name || 'Customer'}</p>
                  <p className={styles.infosub}>{order.customerId?.phone}</p>
                </div>
              </div>
              <div className={styles.inforow}>
                <Phone className={styles.brandicon} />
                <a href={`tel:${order.contactPhone}`} className={styles.phonelink}>
                  {order.contactPhone}
                </a>
              </div>
              <div className={styles.inforow}>
                <MapPin className={styles.brandicon} />
                <span className={styles.infotext}>{formatDhaAddress(order.address)}</span>
              </div>
              <div className={styles.inforow}>
                <Calendar className={styles.brandicon} />
                <span>{formatPickupDate(order.pickupDate)}</span>
              </div>
              <div className={styles.inforow}>
                <Clock className={styles.brandicon} />
                <span>{formatSlotLabel(order.timeSlot)}</span>
              </div>
              {order.instructions && (
                <div className={styles.instructions}>
                  <span className={styles.strong}>Customer Instructions:</span>{' '}
                  {order.instructions}
                </div>
              )}
            </div>
          </Card>

          <Card className={styles.card}>
            <div className={styles.sectionhead}>
              <h2 className={styles.cardtitle}>Status History</h2>
            </div>
            <ol className={styles.timeline}>
              {(order.statusHistory || []).map((entry, idx) => {
                const meta = ORDER_STATUS_META[entry.status] || {
                  label: entry.status,
                  color: 'slate',
                };
                const cancelledStep = entry.status === 'cancelled';
                return (
                  <li key={`${entry.status}-${idx}`} className={styles.step}>
                    <div
                      className={[styles.stepdot, cancelledStep ? styles.stepdotcancel : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {cancelledStep ? (
                        <XCircle className={styles.icon} />
                      ) : (
                        <Check className={styles.icon} />
                      )}
                    </div>
                    <div className={styles.stepbody}>
                      <p className={styles.steplabel}>{meta.label}</p>
                      <p className={styles.steptime}>
                        {formatDateTime(entry.changedAt)} • {entry.changedBy?.name || 'System'}
                      </p>
                      {entry.note && <p className={styles.stepnote}>{entry.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </div>

      <Modal
        open={cancelConfirmOpen}
        onClose={() => !updatingStatus && setCancelConfirmOpen(false)}
        title="Confirm Order Cancellation?"
        subtitle={order.orderNumber}
      >
        <div className={styles.modalbody}>
          <p>
            This order will be permanently marked as <span className={styles.strong}>Cancelled</span>{' '}
            and its reserved pickup slot ({formatPickupDate(order.pickupDate)},{' '}
            {formatSlotLabel(order.timeSlot)}) will be freed.
          </p>
          <div className={styles.reasonrose}>
            <span className={styles.strong}>Reason:</span> {statusNote}
          </div>
        </div>
        <div className={styles.modalactions}>
          <Button
            variant="outline"
            disabled={updatingStatus}
            onClick={() => setCancelConfirmOpen(false)}
          >
            Go Back
          </Button>
          <Button variant="danger" loading={updatingStatus} onClick={submitStatusUpdate}>
            Yes, Cancel Order
          </Button>
        </div>
      </Modal>

      <Modal
        open={billConfirmOpen}
        onClose={() => !savingBill && setBillConfirmOpen(false)}
        title="Confirm Updated Bill?"
        subtitle={order.orderNumber}
      >
        <div className={styles.modalbody}>
          <p>
            The customer will immediately see the updated bill and reason on their Order Details
            page.
          </p>
          <div className={styles.modalbox}>
            <div className={styles.sumrow}>
              <span>Previous Total:</span>
              <span className={styles.sumval}>{formatPkrAmount(order.totalAmount)}</span>
            </div>
            <div className={styles.sumrow}>
              <span>New Subtotal:</span>
              <span className={styles.sumval}>{formatPkrAmount(draftSubtotal)}</span>
            </div>
            {parsedDiscount > 0 && (
              <div className={styles.discountrow}>
                <span>Discount:</span>
                <span>− {formatPkrAmount(parsedDiscount)}</span>
              </div>
            )}
            <div className={styles.totalrow}>
              <span>New Total:</span>
              <span>{formatPkrAmount(draftTotal)}</span>
            </div>
          </div>
          <div className={styles.reasonamber}>
            <span className={styles.strong}>Reason:</span> {draftReason}
          </div>
        </div>

        <div className={styles.modalactions}>
          <Button
            variant="outline"
            disabled={savingBill}
            onClick={() => setBillConfirmOpen(false)}
          >
            Back
          </Button>
          <Button loading={savingBill} onClick={submitBillEdit}>
            Save Updated Bill
          </Button>
        </div>
      </Modal>
    </div>
  );
}
