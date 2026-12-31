import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Package,
  ShieldCheck,
  Tag,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getUsersApi } from '../../api/admin.api';
import { getAdminOrdersApi, getAdminOrderStatsApi } from '../../api/adminOrder.api';
import { formatPickupDate, formatSlotLabel, ORDER_STATUS_META } from '../../utils/orders';
import { formatPkrAmount } from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import styles from './AdminDashboard.module.css';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [orderStats, setOrderStats] = useState({
    todayOrders: 0,
    pendingCount: 0,
    readyCount: 0,
    todayDeliveredCount: 0,
    todayDeliveredRevenue: 0,
    inProgressCount: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [userStats, setUserStats] = useState({
    totalUsers: 0,
    customersCount: 0,
    ridersCount: 0,
    activeCount: 0,
  });

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [statsRes, ordersRes, usersRes] = await Promise.all([
          getAdminOrderStatsApi(),
          getAdminOrdersApi({ page: 1, limit: 5 }),
          getUsersApi({ page: 1, limit: 5 }),
        ]);

        if (!active) return;
        setOrderStats(statsRes.data || {});
        setRecentOrders(ordersRes.data?.orders || []);
        setUserStats(usersRes.data?.stats || {});
      } catch (error) {
        if (active) {
          toast.error(getErrorMessage(error, 'Failed to load dashboard stats'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      <Card className={styles.banner}>
        <div className={styles.bannerinner}>
          <div className={styles.bannercopy}>
            <div className={styles.pill}>
              <ShieldCheck className={styles.pillicon} />
              <span>Admin Control Panel</span>
            </div>
            <h1 className={styles.heading}>Welcome, {user?.name}</h1>
            <p className={styles.subtitle}>
              Track daily orders, manage statuses and bills, and oversee DHA Phases 1–4 operations.
            </p>
          </div>

          <div className={styles.actions}>
            <Link to="/admin/orders" className={styles.primarylink}>
              <ClipboardList className={styles.btnicon} />
              <span>Manage Orders</span>
            </Link>
            <Link to="/admin/services" className={styles.ghostlink}>
              <Tag className={styles.btnicon} />
              <span>Services</span>
            </Link>
            <Link to="/admin/riders/new" className={styles.ghostlink}>
              <UserPlus className={styles.btnicon} />
              <span>Add Rider</span>
            </Link>
          </div>
        </div>
      </Card>

      <div className={styles.stats}>
        <StatCard
          label="Today's Orders"
          value={loading ? '—' : orderStats.todayOrders}
          icon={Package}
          accent="indigo"
          hint="Placed today (PKT)"
          actionTo="/admin/orders"
          actionLabel="View orders"
        />
        <StatCard
          label="Pending"
          value={loading ? '—' : orderStats.pendingCount}
          icon={CalendarClock}
          accent="amber"
          hint="Pending & confirmed"
          actionTo="/admin/orders"
          actionLabel="Review queue"
        />
        <StatCard
          label="Ready"
          value={loading ? '—' : orderStats.readyCount}
          icon={CheckCircle2}
          accent="teal"
          hint="Ready & out for delivery"
          actionTo="/admin/orders"
          actionLabel="Dispatch"
        />
        <StatCard
          label="Today's Revenue"
          value={loading ? '—' : formatPkrAmount(orderStats.todayDeliveredRevenue)}
          icon={Banknote}
          accent="emerald"
          hint={loading ? '' : `${orderStats.todayDeliveredCount} delivered today`}
        />
      </div>

      <div className={styles.main}>
        <Card className={styles.panel}>
          <div className={styles.panelhead}>
            <div>
              <h2 className={styles.paneltitle}>Recent Orders</h2>
              <p className={styles.panelsub}>Latest incoming customer laundry orders</p>
            </div>
            <Link to="/admin/orders" className={styles.textlink}>
              <span>All Orders</span>
              <ArrowRight className={styles.btnicon} />
            </Link>
          </div>

          {loading ? (
            <div className={styles.loading}>
              <Loader2 className={styles.spinner} />
              <span>Loading orders...</span>
            </div>
          ) : recentOrders.length === 0 ? (
            <p className={styles.empty}>No orders placed yet.</p>
          ) : (
            <div className={styles.orderlist}>
              {recentOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status] || {
                  label: order.status,
                  color: 'slate',
                };
                return (
                  <Link
                    key={order._id}
                    to={`/admin/orders/${order._id}`}
                    className={styles.orderrow}
                  >
                    <div className={styles.orderinfo}>
                      <div className={styles.orderhead}>
                        <span className={styles.ordernum}>{order.orderNumber}</span>
                        <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                      </div>
                      <p className={styles.ordermeta}>
                        {order.customerId?.name || 'Customer'} •{' '}
                        {formatPickupDate(order.pickupDate)} ({formatSlotLabel(order.timeSlot)})
                      </p>
                    </div>
                    <span className={styles.orderamount}>
                      {formatPkrAmount(order.totalAmount)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card className={styles.sidepanel}>
          <div className={styles.sidehead}>
            <h2 className={styles.paneltitle}>Accounts Overview</h2>
            <Link to="/admin/users" className={styles.textlink}>
              Manage
            </Link>
          </div>

          <div className={styles.minigrid}>
            <div className={styles.minibox}>
              <p className={styles.minilabel}>Customers</p>
              <p className={styles.minival}>{loading ? '—' : userStats.customersCount}</p>
            </div>
            <div className={styles.minibox}>
              <p className={styles.minilabel}>Riders</p>
              <p className={styles.minival}>{loading ? '—' : userStats.ridersCount}</p>
            </div>
            <div className={styles.minibox}>
              <p className={styles.minilabel}>In Progress</p>
              <p className={styles.minivalaccent}>
                {loading ? '—' : orderStats.inProgressCount}
              </p>
            </div>
            <div className={styles.minibox}>
              <p className={styles.minilabel}>Total Users</p>
              <p className={styles.minival}>{loading ? '—' : userStats.totalUsers}</p>
            </div>
          </div>

          <div className={styles.quicklinks}>
            <Link to="/admin/users" className={styles.outlinelink}>
              <Users className={styles.btnicon} />
              <span>User Management</span>
            </Link>
            <Link to="/admin/services" className={styles.outlinelink}>
              <Tag className={styles.btnicon} />
              <span>Services &amp; Rates</span>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
