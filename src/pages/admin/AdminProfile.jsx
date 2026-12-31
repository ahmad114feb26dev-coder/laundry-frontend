import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateMeApi } from '../../api/auth.api';
import { basicProfileSchema } from '../../utils/validation';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';
import { RoleBadge, StatusBadge } from '../../components/Badge';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import styles from './AdminProfile.module.css';

export default function AdminProfile() {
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
      toast.success('Admin profile updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'));
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.title}>Admin Profile</h1>
        <p className={styles.subtitle}>
          Update your admin display name and rotate your password regularly.
        </p>
      </div>

      <Card className={styles.card}>
        <div className={styles.cardhead}>
          <div className={styles.identity}>
            <div className={styles.badge}>
              <ShieldCheck className={styles.badgeicon} />
            </div>
            <div>
              <h2 className={styles.cardtitle}>Administrator Details</h2>
              <p className={styles.cardsub}>Full system access</p>
            </div>
          </div>
          <div className={styles.pills}>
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
            <FormInput label="Phone Number" value={user?.phone || ''} disabled />
          </div>

          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isDirty}
            className={styles.submitbtn}
          >
            Save Changes
          </Button>
        </form>
      </Card>

      <ChangePasswordCard />
    </div>
  );
}
