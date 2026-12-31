import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Info, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { loginSchema } from '../../utils/validation';
import { getDashboardPath } from '../../utils/roles';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import PasswordInput from '../../components/PasswordInput';
import Button from '../../components/Button';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      phone: '',
      password: '',
    },
  });

  async function onSubmit(values) {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name}!`);

      const requestedPath = location.state?.from?.pathname;
      const rolePrefix = `/${user.role}/`;
      const destination =
        requestedPath && requestedPath.startsWith(rolePrefix)
          ? requestedPath
          : getDashboardPath(user.role);

      navigate(destination, { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to log in'));
    }
  }

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <Lock className={styles.icon} />
          </div>
          <h1 className={styles.title}>Welcome Back</h1>
          <p className={styles.subtitle}>Sign in for Customer, Rider, or Admin access</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          <FormInput
            label="Phone Number"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+923001234567"
            hint="Format: +923XXXXXXXXX"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <PasswordInput
            label="Password"
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" fullWidth loading={isSubmitting} size="lg">
            Sign In
          </Button>
        </form>

        <div className={styles.notice}>
          <Info className={styles.info} />
          <p>
            <span className={styles.strong}>Forgot password?</span> Contact DHA Laundry Admin to
            reset your password safely.
          </p>
        </div>

        <p className={styles.footer}>
          New customer?{' '}
          <Link to="/signup" className={styles.link}>
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
