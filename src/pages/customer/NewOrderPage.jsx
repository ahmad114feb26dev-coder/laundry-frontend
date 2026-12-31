import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getPublicServicesApi } from '../../api/service.api';
import { createOrderApi, getTimeSlotsApi } from '../../api/order.api';
import { orderPickupSchema } from '../../utils/validation';
import { DHA_PHASES, formatDhaAddress } from '../../utils/roles';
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
import {
  buildDateOptions,
  clearSavedCart,
  formatPickupDate,
  formatSlotLabel,
  generateIdempotencyKey,
  loadSavedCart,
  saveCart,
} from '../../utils/orders';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import styles from './NewOrderPage.module.css';

const SERVICE_TABS = [{ value: 'all', label: 'All' }, ...SERVICE_TYPE_OPTIONS];
const PHASE_OPTIONS = DHA_PHASES.map((phase) => ({
  value: String(phase),
  label: `DHA Phase ${phase}`,
}));

const STEPS = [
  { num: 1, label: 'Items' },
  { num: 2, label: 'Pickup' },
  { num: 3, label: 'Review' },
];

export default function NewOrderPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [reorderBanner, setReorderBanner] = useState(location.state?.reorderSummary || null);

  const [step, setStep] = useState(1);

  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState(null);

  const [activeTab, setActiveTab] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [cartQuantities, setCartQuantities] = useState({});
  const [cartHydrated, setCartHydrated] = useState(false);

  const [orderConfig, setOrderConfig] = useState({
    today: '',
    maxDate: '',
    minOrderAmount: 200,
    deliveryCharge: 100,
  });
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);

  const [reviewSyncing, setReviewSyncing] = useState(false);
  const [priceAlert, setPriceAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const step1PricesRef = useRef({});

  const {
    register,
    watch,
    setValue,
    trigger,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(orderPickupSchema),
    defaultValues: {
      pickupDate: '',
      timeSlot: '',
      address: {
        houseNo: user?.address?.houseNo || '',
        street: user?.address?.street || '',
        phase: String(user?.address?.phase || 1),
        landmark: user?.address?.landmark || '',
      },
      contactPhone: user?.phone || '',
      instructions: '',
    },
  });

  const watchedDate = watch('pickupDate');
  const watchedSlot = watch('timeSlot');
  const watchedInstructions = watch('instructions') || '';

  useEffect(() => {
    const saved = loadSavedCart(user?._id);
    if (saved) {
      if (saved.quantities && typeof saved.quantities === 'object') {
        const sanitized = {};
        for (const [id, qty] of Object.entries(saved.quantities)) {
          const parsed = Number(qty);
          if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 100) {
            sanitized[id] = parsed;
          }
        }
        setCartQuantities(sanitized);
      }
      if (saved.instructions) {
        setValue('instructions', saved.instructions);
      }
      if (saved.pickupDate) {
        setValue('pickupDate', saved.pickupDate);
      }
      if (saved.timeSlot) {
        setValue('timeSlot', saved.timeSlot);
      }
    }
    setCartHydrated(true);
  }, [user?._id, setValue]);

  useEffect(() => {
    if (!user) return;
    if (!getValues('contactPhone') && user.phone) {
      setValue('contactPhone', user.phone);
    }
    if (!getValues('address.houseNo') && user.address?.houseNo) {
      setValue('address.houseNo', user.address.houseNo);
      setValue('address.street', user.address.street || '');
      setValue('address.phase', String(user.address.phase || 1));
      setValue('address.landmark', user.address.landmark || '');
    }
  }, [user, getValues, setValue]);

  useEffect(() => {
    if (!cartHydrated) return;
    saveCart(user?._id, {
      quantities: cartQuantities,
      pickupDate: watchedDate,
      timeSlot: watchedSlot,
      instructions: watchedInstructions,
    });
    idempotencyKeyRef.current = generateIdempotencyKey();
  }, [cartHydrated, user?._id, cartQuantities, watchedDate, watchedSlot, watchedInstructions]);

  const fetchServices = useCallback(async () => {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const res = await getPublicServicesApi();
      const list = res.data?.services || [];
      setServices(list);
      return list;
    } catch (err) {
      setServicesError(getErrorMessage(err, 'Failed to load laundry services'));
      return null;
    } finally {
      setServicesLoading(false);
    }
  }, []);

  const fetchTimeSlots = useCallback(
    async (dateToFetch) => {
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const res = await getTimeSlotsApi(dateToFetch);
        const data = res.data;
        setOrderConfig({
          today: data.today,
          maxDate: data.maxDate,
          minOrderAmount: data.minOrderAmount,
          deliveryCharge: data.deliveryCharge,
        });
        setSlots(data.slots || []);

        if (!dateToFetch || data.date !== dateToFetch) {
          setValue('pickupDate', data.date);
        }

        const currentSelectedSlot = getValues('timeSlot');
        const matching = (data.slots || []).find((s) => s.id === currentSelectedSlot);
        if (currentSelectedSlot && (!matching || !matching.available)) {
          setValue('timeSlot', '');
        }
      } catch (err) {
        if (dateToFetch && err?.response?.data?.code === 'PAST_DATE') {
          setValue('pickupDate', '');
          setValue('timeSlot', '');
          return fetchTimeSlots(undefined);
        }
        setSlotsError(getErrorMessage(err, 'Could not load available pickup slots'));
      } finally {
        setSlotsLoading(false);
      }
      return undefined;
    },
    [getValues, setValue]
  );

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  useEffect(() => {
    if (!cartHydrated) return;
    fetchTimeSlots(watchedDate || undefined);
  }, [cartHydrated, watchedDate, fetchTimeSlots]);

  const serviceMap = useMemo(
    () => new Map(services.map((srv) => [srv._id, srv])),
    [services]
  );

  const filteredServices = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return services.filter((srv) => {
      if (activeTab !== 'all' && srv.serviceType !== activeTab) return false;
      if (categoryFilter !== 'all' && srv.category !== categoryFilter) return false;
      if (query && !srv.itemName.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [services, activeTab, categoryFilter, searchTerm]);

  const cartItems = useMemo(() => {
    const list = [];
    for (const [serviceId, quantity] of Object.entries(cartQuantities)) {
      const service = serviceMap.get(serviceId);
      if (service && quantity > 0) {
        list.push({
          service,
          quantity,
          lineTotal: service.pricePerPiece * quantity,
        });
      }
    }
    return list;
  }, [cartQuantities, serviceMap]);

  const totalPieces = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const subtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [cartItems]
  );
  const deliveryCharge = orderConfig.deliveryCharge;
  const estimatedTotal = totalPieces > 0 ? subtotal + deliveryCharge : 0;
  const meetsMinimum = subtotal >= orderConfig.minOrderAmount;

  const dateOptions = useMemo(
    () => buildDateOptions(orderConfig.today, 7),
    [orderConfig.today]
  );

  function setItemQuantity(serviceId, nextQty) {
    const clamped = Math.max(0, Math.min(100, nextQty));
    setCartQuantities((prev) => {
      const next = { ...prev };
      if (clamped <= 0) {
        delete next[serviceId];
      } else {
        next[serviceId] = clamped;
      }
      return next;
    });
  }

  function clearCart() {
    setCartQuantities({});
    setPriceAlert(null);
  }

  function handleProceedToStep2() {
    if (cartItems.length === 0) {
      toast.error('Please add at least one item');
      return;
    }
    if (!meetsMinimum) {
      toast.error(`Minimum order subtotal is ${formatPkrAmount(orderConfig.minOrderAmount)}`);
      return;
    }
    const snapshot = {};
    for (const item of cartItems) {
      snapshot[item.service._id] = item.service.pricePerPiece;
    }
    step1PricesRef.current = snapshot;
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleProceedToStep3() {
    const valid = await trigger([
      'pickupDate',
      'timeSlot',
      'address.houseNo',
      'address.street',
      'address.phase',
      'address.landmark',
      'contactPhone',
      'instructions',
    ]);
    if (!valid) {
      toast.error('Please fix the highlighted pickup details');
      return;
    }

    const selectedSlotObj = slots.find((s) => s.id === getValues('timeSlot'));
    if (!selectedSlotObj || !selectedSlotObj.available) {
      toast.error('Please select an available pickup time slot');
      return;
    }

    setReviewSyncing(true);
    setPriceAlert(null);
    const freshList = await fetchServices();
    setReviewSyncing(false);

    if (freshList) {
      const freshMap = new Map(freshList.map((s) => [s._id, s]));
      let oldSubtotal = 0;
      let newSubtotal = 0;
      let anyPriceChanged = false;
      const unavailableNames = [];

      for (const [serviceId, qty] of Object.entries(cartQuantities)) {
        const oldPrice = step1PricesRef.current[serviceId];
        const freshSrv = freshMap.get(serviceId);
        if (!freshSrv) {
          unavailableNames.push(serviceMap.get(serviceId)?.itemName || 'An item');
          setItemQuantity(serviceId, 0);
          continue;
        }
        oldSubtotal += (oldPrice ?? freshSrv.pricePerPiece) * qty;
        newSubtotal += freshSrv.pricePerPiece * qty;
        if (oldPrice !== undefined && oldPrice !== freshSrv.pricePerPiece) {
          anyPriceChanged = true;
        }
      }

      if (unavailableNames.length > 0) {
        toast.error(`${unavailableNames.join(', ')} is no longer available and was removed.`);
        setStep(1);
        return;
      }

      if (anyPriceChanged) {
        setPriceAlert({
          previousTotal: oldSubtotal + deliveryCharge,
          newTotal: newSubtotal + deliveryCharge,
        });
      }
    }

    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleConfirmOrder() {
    if (submitting) return;
    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      setStep(1);
      return;
    }

    const values = getValues();
    const reviewedTotal = estimatedTotal;

    const payload = {
      items: cartItems.map((entry) => ({
        serviceId: entry.service._id,
        quantity: entry.quantity,
      })),
      pickupDate: values.pickupDate,
      timeSlot: values.timeSlot,
      address: {
        houseNo: values.address.houseNo.trim(),
        street: values.address.street.trim(),
        phase: Number(values.address.phase),
        landmark: (values.address.landmark || '').trim(),
      },
      contactPhone: values.contactPhone.trim(),
      instructions: (values.instructions || '').trim(),
    };

    setSubmitting(true);
    try {
      const response = await createOrderApi(payload, idempotencyKeyRef.current);
      const createdOrder = response.data?.order;

      clearSavedCart(user?._id);
      setCartQuantities({});
      idempotencyKeyRef.current = generateIdempotencyKey();

      const priceChangedAtConfirm =
        typeof createdOrder?.totalAmount === 'number' &&
        createdOrder.totalAmount !== reviewedTotal;

      if (priceChangedAtConfirm) {
        toast.success(
          `Order ${createdOrder.orderNumber} confirmed! Updated total: ${formatPkrAmount(createdOrder.totalAmount)}`
        );
      } else {
        toast.success(`Order ${createdOrder.orderNumber} placed successfully!`);
      }

      navigate(`/customer/orders/${createdOrder._id}`, {
        replace: true,
        state: {
          justPlaced: true,
          priceChanged: priceChangedAtConfirm,
          previousTotal: reviewedTotal,
          confirmedTotal: createdOrder.totalAmount,
        },
      });
    } catch (err) {
      const code = err?.response?.data?.code;
      const message = getErrorMessage(err, 'Failed to place order');
      toast.error(message);

      if (code === 'SLOT_FULL' || code === 'PAST_TIME_SLOT') {
        await fetchTimeSlots(values.pickupDate);
        setStep(2);
      } else if (code === 'UNAVAILABLE_SERVICE' || code === 'BELOW_MINIMUM_ORDER') {
        await fetchServices();
        setStep(1);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const reviewValues = getValues();

  return (
    <div
      className={[styles.page, step === 1 && totalPieces > 0 ? styles.padded : '']
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Place New Order</h1>
          <p className={styles.subtitle}>
            Cash on Delivery • Minimum order {formatPkrAmount(orderConfig.minOrderAmount)}
          </p>
        </div>

        <ol className={styles.stepper} aria-label="Checkout steps">
          {STEPS.map((s) => {
            const isCompleted = step > s.num;
            const isCurrent = step === s.num;
            return (
              <li
                key={s.num}
                className={[
                  styles.step,
                  isCurrent ? styles.stepcurrent : isCompleted ? styles.stepdone : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className={styles.stepnum}>
                  {isCompleted ? <Check className={styles.icon} /> : s.num}
                </span>
                <span>{s.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {step === 1 && (
        <div className={styles.page}>
          {reorderBanner && (
            <Card className={styles.banner}>
              <div>
                <strong>Reordering from {reorderBanner.fromOrderNumber}</strong>
                <p className={styles.meta}>
                  Available items were added using today&apos;s current rates. Please select a new
                  pickup date and time slot in Step 2.
                </p>
                {reorderBanner.skippedItems?.length > 0 && (
                  <p className={styles.skip}>
                    Skipped discontinued/inactive services: {reorderBanner.skippedItems.join(', ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReorderBanner(null)}
                className={styles.dismiss}
              >
                Dismiss
              </button>
            </Card>
          )}

          <div role="tablist" aria-label="Service type tabs" className={styles.tabs}>
            {SERVICE_TABS.map((tab) => {
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.value)}
                  className={[styles.tab, isActive ? styles.tabactive : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Card className={styles.filters}>
            <div className={styles.filtergrid}>
              <div className={styles.searchwrap}>
                <Search className={styles.searchicon} />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Shirt, Pant, Bedsheet..."
                  aria-label="Search items"
                  className={styles.searchinput}
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Category filter"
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
          </Card>

          {servicesLoading ? (
            <div className={styles.grid}>
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className={styles.skeleton}>
                  <div className={styles.bar} style={{ width: '50%' }} />
                  <div className={styles.bar} style={{ width: '75%' }} />
                </Card>
              ))}
            </div>
          ) : servicesError ? (
            <Card className={styles.state}>
              <AlertCircle className={styles.accenticon} />
              <p className={styles.itemtitle}>{servicesError}</p>
              <Button variant="outline" size="sm" onClick={fetchServices}>
                <RefreshCw className={styles.icon} />
                <span>Retry</span>
              </Button>
            </Card>
          ) : filteredServices.length === 0 ? (
            <Card className={styles.state}>
              <ShoppingBag className={styles.accenticon} />
              <p className={styles.itemtitle}>No items match your filter</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveTab('all');
                  setCategoryFilter('all');
                  setSearchTerm('');
                }}
              >
                Reset Filters
              </Button>
            </Card>
          ) : (
            <div className={styles.grid}>
              {filteredServices.map((srv) => {
                const qty = cartQuantities[srv._id] || 0;
                const lineTotal = qty * srv.pricePerPiece;

                return (
                  <Card
                    key={srv._id}
                    className={[styles.itemcard, qty > 0 ? styles.selected : '']
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className={styles.media}>
                      <img
                        src={getServiceImage(srv)}
                        alt={srv.itemName}
                        loading="lazy"
                        className={styles.photo}
                      />
                    </div>

                    <div className={styles.cardbody}>
                      <div className={styles.itemtop}>
                        <div className={styles.iteminfo}>
                          <h2 className={styles.itemtitle}>{srv.itemName}</h2>
                          <div className={styles.badges}>
                            <Badge color={SERVICE_CATEGORY_BADGE_COLORS[srv.category]}>
                              {SERVICE_CATEGORY_LABELS[srv.category]}
                            </Badge>
                            <Badge color={SERVICE_TYPE_BADGE_COLORS[srv.serviceType]}>
                              {SERVICE_TYPE_LABELS[srv.serviceType]}
                            </Badge>
                          </div>
                        </div>
                        <span className={styles.price}>{formatPkrPerPiece(srv.pricePerPiece)}</span>
                      </div>

                      <div className={styles.itemfoot}>
                        <div>
                          <span className={styles.meta}>Line Total</span>
                          <p className={styles.itemtitle}>
                            {qty > 0 ? formatPkrAmount(lineTotal) : '—'}
                          </p>
                        </div>

                        <div className={styles.qtybox}>
                          <button
                            type="button"
                            onClick={() => setItemQuantity(srv._id, qty - 1)}
                            disabled={qty <= 0}
                            aria-label={`Remove one ${srv.itemName}`}
                            className={styles.qtybtn}
                          >
                            <Minus className={styles.icon} />
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Quantity for ${srv.itemName}`}
                            value={qty === 0 ? '' : String(qty)}
                            placeholder="0"
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '');
                              setItemQuantity(srv._id, digits ? parseInt(digits, 10) : 0);
                            }}
                            className={styles.qtyinput}
                          />
                          <button
                            type="button"
                            onClick={() => setItemQuantity(srv._id, qty + 1)}
                            disabled={qty >= 100}
                            aria-label={`Add one ${srv.itemName}`}
                            className={styles.qtybtn}
                          >
                            <Plus className={styles.icon} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {totalPieces > 0 && (
            <div className={styles.sticky}>
              <div className={styles.stickyinner}>
                <div>
                  <p className={styles.meta}>
                    {totalPieces} {totalPieces === 1 ? 'piece' : 'pieces'} • Delivery{' '}
                    {formatPkrAmount(deliveryCharge)}
                  </p>
                  <p className={styles.total}>Est. {formatPkrAmount(estimatedTotal)}</p>
                  {!meetsMinimum && (
                    <p className={styles.minwarn}>
                      Add {formatPkrAmount(orderConfig.minOrderAmount - subtotal)} more (min{' '}
                      {formatPkrAmount(orderConfig.minOrderAmount)})
                    </p>
                  )}
                </div>

                <div className={styles.stickyactions}>
                  <button
                    type="button"
                    onClick={clearCart}
                    aria-label="Clear cart"
                    className={styles.clearbtn}
                  >
                    <Trash2 className={styles.icon} />
                  </button>
                  <Button size="md" disabled={!meetsMinimum} onClick={handleProceedToStep2}>
                    <span>Next</span>
                    <ArrowRight className={styles.icon} />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className={styles.narrow}>
          <Card className={styles.section}>
            <div className={styles.sectionhead}>
              <h2 className={styles.sectiontitle}>
                <Calendar className={styles.accenticon} />
                <span>Select Pickup Date</span>
              </h2>
              <span className={styles.meta}>Next 7 days, PKT</span>
            </div>

            <div className={styles.dates}>
              {dateOptions.map((opt) => {
                const selected = watchedDate === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setValue('pickupDate', opt.value, { shouldValidate: true });
                      setValue('timeSlot', '');
                    }}
                    className={[styles.datebtn, selected ? styles.dateactive : '']
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <strong>{opt.dayLabel}</strong>
                    <span className={styles.meta}>{opt.shortDate}</span>
                  </button>
                );
              })}
            </div>
            {errors.pickupDate?.message && (
              <p className={styles.error}>{errors.pickupDate.message}</p>
            )}
          </Card>

          <Card className={styles.section}>
            <div className={styles.sectionhead}>
              <h2 className={styles.sectiontitle}>
                <Clock className={styles.accenticon} />
                <span>Select Time Slot</span>
              </h2>
              {watchedDate && <span className={styles.meta}>{formatPickupDate(watchedDate)}</span>}
            </div>

            {slotsLoading ? (
              <div className={styles.state}>
                <Loader2 className={styles.spinner} />
                <span className={styles.meta}>Checking slot availability...</span>
              </div>
            ) : slotsError ? (
              <div className={styles.state}>
                <p className={styles.error}>{slotsError}</p>
                <Button variant="outline" size="sm" onClick={() => fetchTimeSlots(watchedDate)}>
                  Retry
                </Button>
              </div>
            ) : (
              <div className={styles.slots}>
                {slots.map((slot) => {
                  const selected = watchedSlot === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!slot.available}
                      aria-pressed={selected}
                      onClick={() => setValue('timeSlot', slot.id, { shouldValidate: true })}
                      className={[styles.slotbtn, selected ? styles.slotactive : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <strong>{slot.label}</strong>
                      {slot.isPast ? (
                        <Badge color="slate">Passed</Badge>
                      ) : slot.isFull ? (
                        <Badge color="rose">Slot Full</Badge>
                      ) : (
                        <Badge color="emerald">{slot.remainingCapacity} slots left</Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {!slotsLoading && slots.length > 0 && slots.every((s) => !s.available) && (
              <p className={styles.minwarn}>
                All slots for this date have passed or are full. Please select another date above.
              </p>
            )}
            {errors.timeSlot?.message && <p className={styles.error}>{errors.timeSlot.message}</p>}
          </Card>

          <Card className={styles.section}>
            <h2 className={styles.sectiontitle}>
              <MapPin className={styles.accenticon} />
              <span>Pickup Address &amp; Contact</span>
            </h2>

            <div className={styles.formgrid}>
              <FormInput
                label="House No."
                required
                placeholder="e.g. 42-B"
                error={errors.address?.houseNo?.message}
                {...register('address.houseNo')}
              />
              <FormSelect
                label="DHA Phase"
                required
                options={PHASE_OPTIONS}
                error={errors.address?.phase?.message}
                {...register('address.phase')}
              />
            </div>

            <FormInput
              label="Street"
              required
              placeholder="e.g. Street 7, Sector K"
              error={errors.address?.street?.message}
              {...register('address.street')}
            />

            <div className={styles.formgrid}>
              <FormInput
                label="Landmark (Optional)"
                placeholder="e.g. Near Masjid"
                error={errors.address?.landmark?.message}
                {...register('address.landmark')}
              />
              <FormInput
                label="Contact Phone"
                required
                type="tel"
                inputMode="tel"
                placeholder="+923001234567"
                error={errors.contactPhone?.message}
                {...register('contactPhone')}
              />
            </div>

            <div>
              <div className={styles.sectionhead}>
                <label htmlFor="instructions" className={styles.itemtitle}>
                  Special Instructions (Optional)
                </label>
                <span className={styles.meta}>{watchedInstructions.length} / 300</span>
              </div>
              <textarea
                id="instructions"
                rows={3}
                maxLength={300}
                placeholder="e.g. Ring bell twice, separate delicate whites, starch on kameez..."
                className={styles.textarea}
                {...register('instructions')}
              />
              {errors.instructions?.message && (
                <p className={styles.error}>{errors.instructions.message}</p>
              )}
            </div>
          </Card>

          <div className={styles.navfoot}>
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className={styles.icon} />
              <span>Back to Items</span>
            </Button>
            <Button loading={reviewSyncing} onClick={handleProceedToStep3}>
              <span>Review Order</span>
              <ArrowRight className={styles.icon} />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className={styles.narrow}>
          {priceAlert && (
            <Card className={[styles.banner, styles.warn].join(' ')}>
              <AlertTriangle className={styles.icon} />
              <div>
                <strong>Service prices were recently updated</strong>
                <p className={styles.meta}>
                  Your updated estimated total is{' '}
                  <strong>{formatPkrAmount(priceAlert.newTotal)}</strong> (previously{' '}
                  {formatPkrAmount(priceAlert.previousTotal)}). Please review before confirming.
                </p>
              </div>
            </Card>
          )}

          <Card className={styles.section}>
            <div className={styles.sectionhead}>
              <h2 className={styles.sectiontitle}>
                Order Items ({totalPieces} {totalPieces === 1 ? 'piece' : 'pieces'})
              </h2>
              <button type="button" onClick={() => setStep(1)} className={styles.editbtn}>
                Edit Items
              </button>
            </div>

            <div>
              {cartItems.map(({ service, quantity, lineTotal }) => (
                <div key={service._id} className={styles.reviewrow}>
                  <div className={styles.reviewleft}>
                    <img
                      src={getServiceImage(service)}
                      alt={service.itemName}
                      loading="lazy"
                      className={styles.thumb}
                    />
                    <div className={styles.iteminfo}>
                      <p className={styles.itemtitle}>{service.itemName}</p>
                      <p className={styles.meta}>
                        {SERVICE_CATEGORY_LABELS[service.category]} •{' '}
                        {SERVICE_TYPE_LABELS[service.serviceType]} • {quantity} &times; Rs.{' '}
                        {service.pricePerPiece}
                      </p>
                    </div>
                  </div>
                  <strong className={styles.price}>{formatPkrAmount(lineTotal)}</strong>
                </div>
              ))}
            </div>

            <div className={styles.totals}>
              <div className={styles.totalrow}>
                <span>Subtotal</span>
                <strong>{formatPkrAmount(subtotal)}</strong>
              </div>
              <div className={styles.totalrow}>
                <span>Delivery Charge</span>
                <strong>{formatPkrAmount(deliveryCharge)}</strong>
              </div>
              <div className={[styles.totalrow, styles.grand].join(' ')}>
                <span>Total (Cash on Delivery)</span>
                <span>{formatPkrAmount(estimatedTotal)}</span>
              </div>
            </div>
          </Card>

          <Card className={styles.section}>
            <div className={styles.sectionhead}>
              <h2 className={styles.sectiontitle}>Pickup Details</h2>
              <button type="button" onClick={() => setStep(2)} className={styles.editbtn}>
                Edit Pickup
              </button>
            </div>

            <div className={styles.detailrow}>
              <Calendar className={styles.accenticon} />
              <span>
                <strong>{formatPickupDate(reviewValues.pickupDate)}</strong> •{' '}
                {formatSlotLabel(reviewValues.timeSlot)}
              </span>
            </div>
            <div className={styles.detailrow}>
              <MapPin className={styles.accenticon} />
              <span>{formatDhaAddress(reviewValues.address)}</span>
            </div>
            <div className={styles.detailrow}>
              <Phone className={styles.accenticon} />
              <span>{reviewValues.contactPhone}</span>
            </div>
            {reviewValues.instructions && (
              <div className={styles.totals}>
                <strong>Instructions:</strong> {reviewValues.instructions}
              </div>
            )}
          </Card>

          <div className={styles.navfoot}>
            <Button variant="outline" disabled={submitting} onClick={() => setStep(2)}>
              <ArrowLeft className={styles.icon} />
              <span>Back</span>
            </Button>
            <Button
              size="lg"
              loading={submitting}
              disabled={submitting}
              onClick={handleConfirmOrder}
            >
              <CheckCircle2 className={styles.icon} />
              <span>Confirm Order ({formatPkrAmount(estimatedTotal)})</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
