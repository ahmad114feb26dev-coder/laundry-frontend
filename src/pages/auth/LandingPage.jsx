import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../utils/roles';
import Card from '../../components/Card';
import styles from './LandingPage.module.css';

const FEATURES = [
  {
    icon: Truck,
    title: 'Doorstep Pickup & Delivery',
    description: 'Dedicated DHA riders collect and deliver fresh, pressed laundry right to your home.',
  },
  {
    icon: MapPin,
    title: 'Built for DHA Phases 1–4',
    description: 'Structured house number, street, phase, and landmark addressing for zero delivery mix-ups.',
  },
  {
    icon: Clock,
    title: 'Fast Turnaround',
    description: 'Reliable wash, iron, and dry-clean schedules designed around busy households.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Accounts & Riders',
    description: 'Every rider is verified and onboarded by our operations admin team.',
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <span className={styles.pill}>
          <MapPin className={styles.smallicon} />
          <span>Serving DHA Phases 1, 2, 3 &amp; 4</span>
        </span>

        <h1 className={styles.title}>
          Fresh Laundry Picked Up &amp; Delivered to Your Doorstep
        </h1>

        <p className={styles.subtitle}>
          One fast, mobile-friendly portal for DHA Laundry customers, delivery riders, and
          operations admins. Create your customer account in under a minute.
        </p>

        <div className={styles.actions}>
          {!loading && user ? (
            <>
              <Link to={getDashboardPath(user.role)} className={styles.primary}>
                <span>Go to My Dashboard</span>
                <ArrowRight className={styles.smallicon} />
              </Link>
              <Link to="/rates" className={styles.outline}>
                View Rate List
              </Link>
            </>
          ) : (
            <>
              <Link to="/signup" className={styles.primary}>
                <span>Create Customer Account</span>
                <ArrowRight className={styles.smallicon} />
              </Link>
              <Link to="/rates" className={styles.soft}>
                View Rate List
              </Link>
              <Link to="/login" className={styles.outline}>
                Login
              </Link>
            </>
          )}
        </div>
      </section>

      <section className={styles.grid}>
        {FEATURES.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className={styles.feature}>
              <div className={styles.badge}>
                <Icon className={styles.icon} />
              </div>
              <h2 className={styles.heading}>{item.title}</h2>
              <p className={styles.copy}>{item.description}</p>
            </Card>
          );
        })}
      </section>

      <section>
        <Card className={styles.banner}>
          <div className={styles.roles}>
            <div>
              <div className={[styles.rolehead, styles.teal].join(' ')}>
                <CheckCircle2 className={styles.smallicon} />
                <span>Customers</span>
              </div>
              <p className={styles.rolecopy}>
                Sign up directly with your Pakistani mobile number (+923XXXXXXXXX) and DHA Phase 1–4
                home address.
              </p>
            </div>
            <div>
              <div className={[styles.rolehead, styles.amber].join(' ')}>
                <CheckCircle2 className={styles.smallicon} />
                <span>Riders</span>
              </div>
              <p className={styles.rolecopy}>
                Rider accounts are provisioned by Admin. Log in from your phone browser with the
                credentials shared by Admin.
              </p>
            </div>
            <div>
              <div className={[styles.rolehead, styles.indigo].join(' ')}>
                <CheckCircle2 className={styles.smallicon} />
                <span>Admin Support</span>
              </div>
              <p className={styles.rolecopy}>
                Forgot your password? Contact DHA Laundry Admin for an instant, secure password
                reset.
              </p>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
