import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import {
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Loader2,
  MapPin,
  Search,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getUsersApi,
  resetUserPasswordApi,
  updateUserStatusApi,
} from '../../api/admin.api';
import { adminResetPasswordSchema } from '../../utils/validation';
import { formatDhaAddress, ROLES } from '../../utils/roles';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import PasswordInput from '../../components/PasswordInput';
import { RoleBadge, StatusBadge } from '../../components/Badge';
import styles from './AdminUsersPage.module.css';

const PAGE_LIMIT = 10;

export default function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [passwordTarget, setPasswordTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset: resetPasswordForm,
    formState: { errors: pwdErrors, isSubmitting: resettingPassword },
  } = useForm({
    resolver: zodResolver(adminResetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getUsersApi({
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
        page,
        limit: PAGE_LIMIT,
      });
      setUsers(response.data?.users || []);
      setPagination(
        response.data?.pagination || { total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 }
      );
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to fetch users'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function handleConfirmStatusToggle() {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    const nextActive = !statusTarget.isActive;

    try {
      const response = await updateUserStatusApi(statusTarget._id, nextActive);
      const updatedUser = response.data?.user;

      setUsers((prev) =>
        prev.map((item) => (item._id === statusTarget._id ? updatedUser || { ...item, isActive: nextActive } : item))
      );

      toast.success(
        nextActive
          ? `${statusTarget.name} has been activated`
          : `${statusTarget.name} has been deactivated and logged out`
      );
      setStatusTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update user status'));
    } finally {
      setUpdatingStatus(false);
    }
  }

  function openResetPasswordModal(targetUser) {
    resetPasswordForm({ newPassword: '', confirmNewPassword: '' });
    setPasswordTarget(targetUser);
  }

  async function handleResetPasswordSubmit(values) {
    if (!passwordTarget) return;
    try {
      await resetUserPasswordApi(passwordTarget._id, values.newPassword);
      toast.success(`Password reset for ${passwordTarget.name}. Old sessions revoked.`);
      setPasswordTarget(null);
      resetPasswordForm();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to reset user password'));
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>User Management</h1>
          <p className={styles.subtitle}>
            Search users, manage account status, or reset forgotten passwords.
          </p>
        </div>

        <Link to="/admin/riders/new" className={styles.addlink}>
          <UserPlus className={styles.icon} />
          <span>Add New Rider</span>
        </Link>
      </div>

      <Card className={styles.filtercard}>
        <div className={styles.filters}>
          <div className={styles.field}>
            <label htmlFor="user-search" className={styles.fieldlabel}>
              Search Users
            </label>
            <div className={styles.searchwrap}>
              <Search className={styles.searchicon} />
              <input
                id="user-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or +923..."
                className={styles.searchinput}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="user-role" className={styles.fieldlabel}>
              Role
            </label>
            <select
              id="user-role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="all">All Roles</option>
              <option value={ROLES.CUSTOMER}>Customers</option>
              <option value={ROLES.RIDER}>Riders</option>
              <option value={ROLES.ADMIN}>Admins</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="user-status" className={styles.fieldlabel}>
              Account Status
            </label>
            <select
              id="user-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className={styles.loading}>
          <Loader2 className={styles.spinner} />
          <span>Loading users...</span>
        </Card>
      ) : users.length === 0 ? (
        <Card className={styles.empty}>
          <p className={styles.emptytitle}>No matching users found</p>
          <p className={styles.emptysub}>
            Try clearing your search or switching role/status filters.
          </p>
        </Card>
      ) : (
        <>
          <div className={styles.cards}>
            {users.map((item) => {
              const isSelf = item._id === currentAdmin?._id;
              return (
                <Card key={item._id} className={styles.usercard}>
                  <dl className={styles.datalist}>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Name</dt>
                      <dd className={styles.dataval}>
                        {item.name}{' '}
                        {isSelf && <span className={styles.selfnote}>(You)</span>}
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Phone</dt>
                      <dd className={styles.dataval}>{item.phone}</dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Role</dt>
                      <dd>
                        <RoleBadge role={item.role} />
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Status</dt>
                      <dd>
                        <StatusBadge isActive={item.isActive} />
                      </dd>
                    </div>
                    {item.role === ROLES.CUSTOMER && item.address && (
                      <div className={styles.datarow}>
                        <dt className={styles.datalabel}>Address</dt>
                        <dd className={styles.addressval}>
                          <MapPin className={styles.pin} />
                          <span>{formatDhaAddress(item.address)}</span>
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className={styles.cardactions}>
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      onClick={() => openResetPasswordModal(item)}
                    >
                      <KeyRound className={styles.smallicon} />
                      <span>Reset Password</span>
                    </Button>

                    <Button
                      variant={item.isActive ? 'dangerOutline' : 'primary'}
                      size="sm"
                      fullWidth
                      disabled={isSelf}
                      onClick={() => setStatusTarget(item)}
                    >
                      {item.isActive ? (
                        <>
                          <UserX className={styles.smallicon} />
                          <span>Deactivate</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className={styles.smallicon} />
                          <span>Activate</span>
                        </>
                      )}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className={styles.tablecard}>
            <div className={styles.tablewrap}>
              <table className={styles.table}>
                <thead className={styles.thead}>
                  <tr>
                    <th className={styles.th}>User</th>
                    <th className={styles.th}>Role</th>
                    <th className={styles.th}>Address</th>
                    <th className={styles.th}>Status</th>
                    <th className={styles.thright}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const isSelf = item._id === currentAdmin?._id;
                    return (
                      <tr key={item._id} className={styles.tr}>
                        <td className={styles.td}>
                          <p className={styles.username}>
                            {item.name}{' '}
                            {isSelf && <span className={styles.selfnote}>(You)</span>}
                          </p>
                          <p className={styles.userphone}>{item.phone}</p>
                        </td>
                        <td className={styles.td}>
                          <RoleBadge role={item.role} />
                        </td>
                        <td className={styles.tdaddress}>
                          {item.role === ROLES.CUSTOMER ? (
                            <span>{formatDhaAddress(item.address)}</span>
                          ) : (
                            <span className={styles.muted}>—</span>
                          )}
                        </td>
                        <td className={styles.td}>
                          <StatusBadge isActive={item.isActive} />
                        </td>
                        <td className={styles.td}>
                          <div className={styles.tableactions}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openResetPasswordModal(item)}
                            >
                              <KeyRound className={styles.smallicon} />
                              <span>Reset Password</span>
                            </Button>
                            <Button
                              variant={item.isActive ? 'dangerOutline' : 'primary'}
                              size="sm"
                              disabled={isSelf}
                              onClick={() => setStatusTarget(item)}
                            >
                              {item.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className={styles.pager}>
            <p className={styles.pageinfo}>
              Showing page <span className={styles.pagestrong}>{pagination.page}</span> of{' '}
              <span className={styles.pagestrong}>{pagination.totalPages}</span> ({pagination.total}{' '}
              total)
            </p>

            <div className={styles.pagerbtns}>
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className={styles.icon} />
                <span>Prev</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight className={styles.icon} />
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => !updatingStatus && setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Deactivate User Account?' : 'Activate User Account?'}
        subtitle={statusTarget ? `${statusTarget.name} (${statusTarget.phone})` : ''}
      >
        <p className={styles.modaltext}>
          {statusTarget?.isActive
            ? 'Deactivating this account immediately blocks login and revokes all active sessions.'
            : 'Reactivating this account allows the user to sign in again.'}
        </p>

        <div className={styles.modalactions}>
          <Button
            variant="outline"
            disabled={updatingStatus}
            onClick={() => setStatusTarget(null)}
          >
            Cancel
          </Button>
          <Button
            variant={statusTarget?.isActive ? 'danger' : 'primary'}
            loading={updatingStatus}
            onClick={handleConfirmStatusToggle}
          >
            {statusTarget?.isActive ? 'Yes, Deactivate' : 'Yes, Activate'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(passwordTarget)}
        onClose={() => !resettingPassword && setPasswordTarget(null)}
        title="Reset User Password"
        subtitle={
          passwordTarget
            ? `Set a new password for ${passwordTarget.name} (${passwordTarget.phone})`
            : ''
        }
      >
        <form onSubmit={handleSubmit(handleResetPasswordSubmit)} className={styles.modalform} noValidate>
          <PasswordInput
            label="New Password"
            required
            autoComplete="new-password"
            placeholder="Min 8 chars, include letter & number"
            error={pwdErrors.newPassword?.message}
            {...register('newPassword')}
          />

          <PasswordInput
            label="Confirm New Password"
            required
            autoComplete="new-password"
            placeholder="Re-enter new password"
            error={pwdErrors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />

          <p className={styles.modalnote}>
            All active login sessions for this user will be revoked immediately.
          </p>

          <div className={styles.modalactions}>
            <Button
              variant="outline"
              disabled={resettingPassword}
              onClick={() => setPasswordTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={resettingPassword}>
              Reset Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
