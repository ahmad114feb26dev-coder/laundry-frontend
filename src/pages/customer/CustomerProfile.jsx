import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { MapPin, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateMeApi } from '../../api/auth.api';
import { customerProfileSchema } from '../../utils/validation';
import { DHA_PHASES } from '../../utils/roles';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import Button from '../../components/Button';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import styles from './CustomerProfile.module.css';

const PHASE_OPTIONS = DHA_PHASES.map((phase) => ({
  value: String(phase),
  label: `DHA Phase ${phase}`,
}));

export default function CustomerProfile() {
  const { user, setUser } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(customerProfileSchema),
    defaultValues: {
      name: user?.name || '',
      address: {
        houseNo: user?.address?.houseNo || '',
        street: user?.address?.street || '',
        phase: String(user?.address?.phase || 1),
        landmark: user?.address?.landmark || '',
      },
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || '',
        address: {
          houseNo: user.address?.houseNo || '',
          street: user.address?.street || '',
          phase: String(user.address?.phase || 1),
          landmark: user.address?.landmark || '',
        },
      });
    }
  }, [user, reset]);

  async function onSubmit(values) {
    try {
      const response = await updateMeApi({
        name: values.name,
        address: {
          houseNo: values.address.houseNo,
          street: values.address.street,
          phase: Number(values.address.phase),
          landmark: values.address.landmark || '',
        },
      });

      if (response.data?.user) {
        setUser(response.data.user);
      }
      toast.success('Profile and address updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'));
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.title}>My Profile</h1>
        <p className={styles.subtitle}>
          Update your name, DHA pickup address, and account password.
        </p>
      </div>

      <Card className={styles.card}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <User className={styles.icon} />
          </div>
          <div className={styles.heading}>
            <h2 className={styles.cardtitle}>Personal &amp; Address Details</h2>
            <p className={styles.cardsub}>
              Your registered phone number is used for login and cannot be changed here.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          <div className={styles.grid}>
            <FormInput
              label="Full Name"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <FormInput
              label="Phone Number"
              value={user?.phone || ''}
              disabled
              hint="Contact admin if you need help with your phone number"
            />
          </div>

          <div className={styles.address}>
            <div className={styles.addresshead}>
              <MapPin className={styles.smallicon} />
              <span>DHA Address (Phases 1–4)</span>
            </div>

            <div className={styles.grid}>
              <FormInput
                label="House No."
                required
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
              error={errors.address?.street?.message}
              {...register('address.street')}
            />

            <FormInput
              label="Landmark (Optional)"
              error={errors.address?.landmark?.message}
              {...register('address.landmark')}
            />
          </div>

          <div className={styles.actions}>
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      <ChangePasswordCard />
    </div>
  );
}
