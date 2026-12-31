import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { MapPin, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { signupSchema } from '../../utils/validation';
import { DHA_PHASES, getDashboardPath } from '../../utils/roles';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import PasswordInput from '../../components/PasswordInput';
import FormSelect from '../../components/FormSelect';
import Button from '../../components/Button';
import styles from './SignupPage.module.css';

const PHASE_OPTIONS = DHA_PHASES.map((phase) => ({
  value: String(phase),
  label: `DHA Phase ${phase}`,
}));

export default function SignupPage() {
  const { register: registerCustomer } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      phone: '',
      password: '',
      confirmPassword: '',
      address: {
        houseNo: '',
        street: '',
        phase: '1',
        landmark: '',
      },
    },
  });

  async function onSubmit(values) {
    try {
      const user = await registerCustomer({
        name: values.name,
        phone: values.phone,
        password: values.password,
        address: {
          houseNo: values.address.houseNo,
          street: values.address.street,
          phase: Number(values.address.phase),
          landmark: values.address.landmark || '',
        },
      });

      toast.success('Account created! Welcome to DHA Laundry.');
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not create account'));
    }
  }

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <UserPlus className={styles.icon} />
          </div>
          <h1 className={styles.title}>Customer Sign Up</h1>
          <p className={styles.subtitle}>
            Register your DHA Phases 1–4 address for doorstep pickup
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          <div className={styles.section}>
            <div className={styles.grid}>
              <FormInput
                label="Full Name"
                required
                autoComplete="name"
                placeholder="e.g. Ali Raza"
                error={errors.name?.message}
                {...register('name')}
              />

              <FormInput
                label="Mobile Number"
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+923001234567"
                hint="Format: +923XXXXXXXXX"
                error={errors.phone?.message}
                {...register('phone')}
              />
            </div>

            <div className={styles.grid}>
              <PasswordInput
                label="Password"
                required
                autoComplete="new-password"
                placeholder="Min 8 chars, letter & number"
                error={errors.password?.message}
                {...register('password')}
              />

              <PasswordInput
                label="Confirm Password"
                required
                autoComplete="new-password"
                placeholder="Re-enter password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
            </div>
          </div>

          <div className={styles.address}>
            <div className={styles.heading}>
              <MapPin className={styles.pin} />
              <span>Pickup &amp; Delivery Address (DHA)</span>
            </div>

            <div className={styles.grid}>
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

            <FormInput
              label="Landmark (Optional)"
              placeholder="e.g. Near Masjid / Main Park"
              error={errors.address?.landmark?.message}
              {...register('address.landmark')}
            />
          </div>

          <Button type="submit" fullWidth loading={isSubmitting} size="lg">
            Create Account
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" className={styles.link}>
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
