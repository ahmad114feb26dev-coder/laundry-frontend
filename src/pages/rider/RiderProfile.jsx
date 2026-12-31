import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Bike } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateMeApi } from '../../api/auth.api';
import { basicProfileSchema } from '../../utils/validation';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';
import { RoleBadge, StatusBadge } from '../../components/Badge';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import styles from './RiderProfile.module.css';

export default function RiderProfile() {
  const { user, setUser } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(basicProfileSchema),
    defaultValues: {
      name: user?.name || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({ name: user.name || '' });
    }
  }, [user, reset]);

  async function onSubmit(values) {
    try {
      const response = await updateMeApi({ name: values.name });
      if (response.data?.user) {
        setUser(response.data.user);
      }
      toast.success('Rider profile updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'));
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.title}>Rider Profile</h1>
        <p className={styles.subtitle}>
          Manage your display name and keep your account password secure.
        </p>
      </div>

      <Card className={styles.card}>
        <div className={styles.header}>
          <div className={styles.headleft}>
            <div className={styles.badge}>
              <Bike className={styles.icon} />
            </div>
            <div>
              <h2 className={styles.cardtitle}>Rider Account</h2>
              <p className={styles.cardsub}>Created and managed by DHA Laundry Admin</p>
            </div>
          </div>
          <div className={styles.badges}>
            <RoleBadge role={user?.role} />
            <StatusBadge isActive={Boolean(user?.isActive)} />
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
              hint="Assigned by admin"
            />
          </div>

          <div className={styles.actions}>
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save Name
            </Button>
          </div>
        </form>
      </Card>

      <ChangePasswordCard />
    </div>
  );
}
