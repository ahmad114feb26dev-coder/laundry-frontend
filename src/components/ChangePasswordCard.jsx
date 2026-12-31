import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ShieldCheck } from 'lucide-react';
import Card from './Card';
import PasswordInput from './PasswordInput';
import Button from './Button';
import { changePasswordSchema } from '../utils/validation';
import { changePasswordApi } from '../api/auth.api';
import { setAccessToken } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/error';
import styles from './ChangePasswordCard.module.css';

export default function ChangePasswordCard() {
  const { setUser } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  async function onSubmit(values) {
    try {
      const response = await changePasswordApi({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });

      if (response.data?.accessToken) {
        setAccessToken(response.data.accessToken);
      }
      if (response.data?.user) {
        setUser(response.data.user);
      }

      toast.success('Password changed. All other sessions have been logged out.');
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to change password'));
    }
  }

  return (
    <Card className={styles.card}>
      <div className={styles.header}>
        <div className={styles.badge}>
          <ShieldCheck className={styles.icon} />
        </div>
        <div className={styles.heading}>
          <h2 className={styles.title}>Change Password</h2>
          <p className={styles.subtitle}>
            Updating your password immediately revokes all active sessions on other devices.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
        <PasswordInput
          label="Current Password"
          required
          autoComplete="current-password"
          placeholder="Enter current password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />

        <div className={styles.grid}>
          <PasswordInput
            label="New Password"
            required
            autoComplete="new-password"
            placeholder="At least 8 characters with a letter & number"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />

          <PasswordInput
            label="Confirm New Password"
            required
            autoComplete="new-password"
            placeholder="Re-enter new password"
            error={errors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />
        </div>

        <div className={styles.actions}>
          <Button type="submit" loading={isSubmitting}>
            Update Password
          </Button>
        </div>
      </form>
    </Card>
  );
}
