import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ArrowLeft, Bike, CheckCircle2 } from 'lucide-react';
import { createRiderApi } from '../../api/admin.api';
import { createRiderSchema } from '../../utils/validation';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import PasswordInput from '../../components/PasswordInput';
import Button from '../../components/Button';
import styles from './CreateRiderPage.module.css';

export default function CreateRiderPage() {
  const [createdRider, setCreatedRider] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createRiderSchema),
    defaultValues: {
      name: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values) {
    try {
      const response = await createRiderApi({
        name: values.name,
        phone: values.phone,
        password: values.password,
      });

      const rider = response.data?.user;
      setCreatedRider(rider);
      toast.success(`Rider ${rider?.name || ''} created successfully`);
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create rider'));
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <Link to="/admin/users" className={styles.backlink}>
          <ArrowLeft className={styles.icon} />
          <span>Back to Users</span>
        </Link>
        <h1 className={styles.title}>Create Rider Account</h1>
        <p className={styles.subtitle}>
          Riders cannot self-register. Create their credentials here and share them securely.
        </p>
      </div>

      {createdRider && (
        <Card className={styles.successcard}>
          <div className={styles.successrow}>
            <CheckCircle2 className={styles.successicon} />
            <div className={styles.successbody}>
              <p className={styles.successtitle}>Rider Account Ready</p>
              <p className={styles.successtext}>
                <span className={styles.strong}>{createdRider.name}</span> ({createdRider.phone})
                can now sign in from any mobile browser.
              </p>
              <div className={styles.successactions}>
                <Button size="sm" variant="outline" onClick={() => setCreatedRider(null)}>
                  Add Another Rider
                </Button>
                <Link to="/admin/users" className={styles.userslink}>
                  View Users List
                </Link>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className={styles.formcard}>
        <div className={styles.cardhead}>
          <div className={styles.badge}>
            <Bike className={styles.badgeicon} />
          </div>
          <div>
            <h2 className={styles.cardtitle}>Rider Credentials</h2>
            <p className={styles.cardsub}>No address required for rider accounts</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          <div className={styles.grid}>
            <FormInput
              label="Rider Full Name"
              required
              placeholder="e.g. Bilal Ahmed"
              error={errors.name?.message}
              {...register('name')}
            />

            <FormInput
              label="Mobile Number"
              required
              type="tel"
              inputMode="tel"
              placeholder="+923001234567"
              hint="Pakistani mobile format: +923XXXXXXXXX"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>

          <div className={styles.grid}>
            <PasswordInput
              label="Initial Password"
              required
              autoComplete="new-password"
              placeholder="Min 8 chars, include letter & number"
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

          <div className={styles.submitwrap}>
            <Button type="submit" fullWidth loading={isSubmitting} size="lg">
              Create Rider
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
