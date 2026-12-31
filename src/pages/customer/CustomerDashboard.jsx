import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Phone,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getMyOrdersApi } from '../../api/order.api';
import { getPublicServicesApi } from '../../api/service.api';
import { formatDhaAddress } from '../../utils/roles';
import {
  formatPickupDate,
  formatSlotLabel,
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
} from '../../utils/orders';
import {
  formatPkrAmount,
  formatPkrPerPiece,
  getServiceImage,
  SERVICE_CATEGORY_BADGE_COLORS,
  SERVICE_CATEGORY_LABELS,
  SERVICE_TYPE_BADGE_COLORS,
  SERVICE_TYPE_LABELS,
} from '../../utils/services';
import Card from '../../components/Card';
import StatCard from '../../components/StatCard';
import Badge, { StatusBadge } from '../../components/Badge';
import styles from './CustomerDashboard.module.css';

function getOrderProgressPercent(status) {
  const idx = ORDER_TIMELINE_STEPS.findIndex((s) => s.key === status);
  if (idx < 0) return 0;
  return Math.round(((idx + 1) / ORDER_TIMELINE_STEPS.length) * 100);
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeOrders, setActiveOrders] = useState([]);
  const [counts, setCounts] = useState({ active: 0, past: 0 });
  const [services, setServices] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [ordersRes, servicesRes] = await Promise.all([
          getMyOrdersApi({ type: 'active', page: 1, limit: 3 }),
          getPublicServicesApi(),
        ]);

        if (!active) return;
        setActiveOrders(ordersRes.data?.orders || []);
        setCounts(ordersRes.data?.counts || { active: 0, past: 0 });
        setServices(servicesRes.data?.services || []);
      } catch {
        // Keep dashboard resilient even if one widget fails
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const featuredServices = useMemo(() => {
    const seenImages = new Set();
    const picked = [];
    for (const srv of services) {
      const img = getServiceImage(srv);
      if (!seenImages.has(img)) {
        seenImages.add(img);
        picked.push(srv);
      }
      if (picked.length >= 6) break;
    }
    return picked;
  }, [services]);

  return (
    <div className={styles.page}>
      <Card className={styles.hero}>
        <div className={styles.heroinner}>
          <div className={styles.herohead}>
            <div className={styles.eyebrow}>
              <span className={styles.tag}>
                <Sparkles className={styles.icon} />
                <span>DHA Laundry Portal</span>
              </span>
              <span className={styles.statuspill}>
                <CheckCircle2 className={styles.icon} />
                <span>{user?.isActive ? 'Active Account' : 'Inactive'}</span>
              </span>
            </div>
            <h1 className={styles.title}>Assalam-o-Alaikum, {user?.name}</h1>
            <p className={styles.subtitle}>
              Freshly washed, pressed &amp; dry-cleaned clothes delivered right to your doorstep in
              DHA Phases 1–4.
            </p>
            <div className={styles.perks}>
              <span className={styles.perk}>
                <Truck className={styles.icon} />
                <span>Doorstep Pickup</span>
              </span>
              <span className={styles.perk}>
                <Clock className={styles.icon} />
                <span>3 Daily Time Slots</span>
              </span>
              <span className={styles.perk}>
                <ShieldCheck className={styles.icon} />
                <span>Cash on Delivery</span>
              </span>
            </div>
          </div>

          <div className={styles.actions}>
            <Link to="/customer/order/new" className={styles.lightbtn}>
              <PlusCircle className={styles.icon} />
              <span>Place New Order</span>
            </Link>
            <Link to="/rates" className={styles.glassbtn}>
              <Calculator className={styles.icon} />
              <span>Browse Rates</span>
            </Link>
          </div>
        </div>
      </Card>

      <div className={styles.stats}>
        <StatCard
          label="Active Orders"
          value={loading ? '—' : counts.active}
          icon={Package}
          accent="teal"
          hint="Currently in progress"
          actionTo="/customer/orders"
          actionLabel="Track orders"
        />
        <StatCard
          label="Order History"
          value={loading ? '—' : counts.past}
          icon={CheckCircle2}
          accent="emerald"
          hint="Delivered & past orders"
          actionTo="/customer/orders"
          actionLabel="View history"
        />
        <StatCard
          label="Service Zone"
          value={user?.address?.phase ? `Phase ${user.address.phase}` : 'DHA'}
          icon={MapPin}
          accent="indigo"
          hint={user?.address?.houseNo ? `House ${user.address.houseNo}` : 'Update address'}
          actionTo="/customer/profile"
          actionLabel="Edit address"
        />
        <StatCard
          label="Available Services"
          value={loading ? '—' : services.length}
          icon={Tag}
          accent="amber"
          hint="Wash, Iron & Dry Clean"
          actionTo="/rates"
          actionLabel="Open rate list"
        />
      </div>

      <div className={styles.main}>
        <div className={styles.column}>
          <Card className={styles.panel}>
            <div className={styles.panelhead}>
              <div>
                <h2 className={styles.paneltitle}>Active Orders</h2>
                <p className={styles.panelsub}>Live status of your ongoing laundry pickups</p>
              </div>
              <Link to="/customer/orders" className={styles.viewall}>
                <span>All Orders</span>
                <ArrowRight className={styles.icon} />
              </Link>
            </div>

            {loading ? (
              <div className={styles.orderlist}>
                {[1, 2].map((i) => (
                  <div key={i} className={styles.skeleton}>
                    <div className={styles.bar} style={{ width: '40%' }} />
                    <div className={styles.bar} style={{ width: '75%' }} />
                  </div>
                ))}
              </div>
            ) : activeOrders.length === 0 ? (
              <div className={styles.emptybox}>
                <div className={styles.emptyiconwrap}>
                  <Package className={styles.bigicon} />
                </div>
                <div>
                  <p className={styles.emptytitle}>No active laundry orders right now</p>
                  <p className={styles.emptycopy}>
                    Select your items, choose a convenient 3-hour pickup slot, and our rider will be
                    at your gate.
                  </p>
                </div>
                <Link to="/customer/order/new" className={styles.primarybtn}>
                  <PlusCircle className={styles.icon} />
                  <span>Schedule a Pickup</span>
                </Link>
              </div>
            ) : (
              <div className={styles.orderlist}>
                {activeOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status] || {
                    label: order.status,
                    color: 'slate',
                  };
                  const pieces = (order.items || []).reduce((sum, i) => sum + i.quantity, 0);
                  const pct = getOrderProgressPercent(order.status);

                  return (
                    <Link
                      key={order._id}
                      to={`/customer/orders/${order._id}`}
                      className={styles.orderitem}
                    >
                      <div className={styles.ordertop}>
                        <div className={styles.orderleft}>
                          <span className={styles.ordernum}>{order.orderNumber}</span>
                          <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                        </div>
                        <span className={styles.orderprice}>
                          {formatPkrAmount(order.totalAmount)}
                        </span>
                      </div>

                      <div className={styles.ordermeta}>
                        <span className={styles.metaitem}>
                          <Calendar className={styles.icon} />
                          <span>{formatPickupDate(order.pickupDate)}</span>
                        </span>
                        <span className={styles.metaitem}>
                          <Clock className={styles.icon} />
                          <span>{formatSlotLabel(order.timeSlot)}</span>
                        </span>
                        <span className={styles.metaitem}>
                          <Package className={styles.icon} />
                          <span>{pieces} pcs</span>
                        </span>
                      </div>

                      <div className={styles.progress}>
                        <div className={styles.track}>
                          <div className={styles.fill} style={{ width: `${pct}%` }} />
                        </div>
                        <div className={styles.progressfoot}>
                          <span>Order Progress ({pct}%)</span>
                          <span className={styles.tracklink}>
                            <span>Track Details</span>
                            <ArrowRight className={styles.icon} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className={styles.column}>
          <Card className={styles.panel}>
            <div>
              <h2 className={styles.paneltitle}>Quick Actions</h2>
              <p className={styles.panelsub}>Jump straight to what you need</p>
            </div>

            <div className={styles.quickgrid}>
              <Link to="/customer/order/new" className={styles.quicktile}>
                <span className={[styles.tileicon, styles.teal].join(' ')}>
                  <PlusCircle className={styles.icon} />
                </span>
                <span className={styles.tiletitle}>New Order</span>
                <span className={styles.tilesub}>Book pickup</span>
              </Link>

              <Link to="/customer/orders" className={styles.quicktile}>
                <span className={[styles.tileicon, styles.indigo].join(' ')}>
                  <Package className={styles.icon} />
                </span>
                <span className={styles.tiletitle}>My Orders</span>
                <span className={styles.tilesub}>Live tracking</span>
              </Link>

              <Link to="/rates" className={styles.quicktile}>
                <span className={[styles.tileicon, styles.amber].join(' ')}>
                  <Calculator className={styles.icon} />
                </span>
                <span className={styles.tiletitle}>Rate List</span>
                <span className={styles.tilesub}>Estimate bill</span>
              </Link>

              <Link to="/customer/profile" className={styles.quicktile}>
                <span className={[styles.tileicon, styles.emerald].join(' ')}>
                  <UserCog className={styles.icon} />
                </span>
                <span className={styles.tiletitle}>Profile</span>
                <span className={styles.tilesub}>Address &amp; security</span>
              </Link>
            </div>
          </Card>

          <Card className={styles.panel}>
            <div className={styles.panelhead}>
              <div>
                <h2 className={styles.paneltitle}>Saved Pickup Address</h2>
                <p className={styles.panelsub}>Auto-filled on every new order</p>
              </div>
              <StatusBadge isActive={Boolean(user?.isActive)} />
            </div>

            <div className={styles.addressbox}>
              <div className={styles.addrrow}>
                <MapPin className={styles.pin} />
                <p className={styles.addrtext}>{formatDhaAddress(user?.address)}</p>
              </div>
              <div className={styles.addrrow}>
                <Phone className={styles.pin} />
                <p className={styles.addrtext}>{user?.phone}</p>
              </div>
            </div>

            <Link to="/customer/profile" className={styles.outlinebtn}>
              <UserCog className={styles.icon} />
              <span>Edit Address &amp; Password</span>
            </Link>
          </Card>
        </div>
      </div>

      {featuredServices.length > 0 && (
        <section className={styles.column}>
          <div className={styles.sectionhead}>
            <div>
              <h2 className={styles.paneltitle}>Popular Laundry Services</h2>
              <p className={styles.panelsub}>
                Transparent per-piece PKR rates with doorstep care
              </p>
            </div>
            <Link to="/rates" className={styles.viewall}>
              <span>View Full Rate List</span>
              <ArrowRight className={styles.icon} />
            </Link>
          </div>

          <div className={styles.showcase}>
            {featuredServices.map((srv) => (
              <Link key={srv._id} to="/customer/order/new" className={styles.productcard}>
                <div className={styles.media}>
                  <img
                    src={getServiceImage(srv)}
                    alt={srv.itemName}
                    loading="lazy"
                    className={styles.photo}
                  />
                </div>
                <div className={styles.productbody}>
                  <div className={styles.producttop}>
                    <h3 className={styles.productname}>{srv.itemName}</h3>
                    <span className={styles.productprice}>
                      {formatPkrPerPiece(srv.pricePerPiece)}
                    </span>
                  </div>
                  <div className={styles.productfoot}>
                    <div className={styles.badges}>
                      <Badge color={SERVICE_CATEGORY_BADGE_COLORS[srv.category]}>
                        {SERVICE_CATEGORY_LABELS[srv.category]}
                      </Badge>
                      <Badge color={SERVICE_TYPE_BADGE_COLORS[srv.serviceType]}>
                        {SERVICE_TYPE_LABELS[srv.serviceType]}
                      </Badge>
                    </div>
                    <span className={styles.ordercta}>
                      <span>Order</span>
                      <ArrowRight className={styles.icon} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className={styles.steps}>
        <Card className={styles.stepcard}>
          <span className={styles.stepnum}>1</span>
          <div className={styles.stepbody}>
            <h3 className={styles.steptitle}>Select Items &amp; Slot</h3>
            <p className={styles.stepcopy}>
              Pick clothes from our rate list and reserve a 3-hour pickup slot.
            </p>
          </div>
        </Card>
        <Card className={styles.stepcard}>
          <span className={styles.stepnum}>2</span>
          <div className={styles.stepbody}>
            <h3 className={styles.steptitle}>Rider Doorstep Pickup</h3>
            <p className={styles.stepcopy}>
              Our DHA rider collects your laundry and verifies counts cleanly.
            </p>
          </div>
        </Card>
        <Card className={styles.stepcard}>
          <span className={styles.stepnum}>3</span>
          <div className={styles.stepbody}>
            <h3 className={styles.steptitle}>Fresh Delivery &amp; COD</h3>
            <p className={styles.stepcopy}>
              Track live status updates and pay cash on delivery once crisp clothes arrive.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
